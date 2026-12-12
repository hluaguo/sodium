import { caseTimings, jobLimit } from "../../scripts/test-runner.ts"
import { buildParity, updateCases } from "./build.ts"
import assert from "node:assert/strict"
import { createReadStream, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import { extname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium, type Browser, type Page } from "playwright-core"
import { components, FRAMEWORKS, getItem, type Framework } from "../../registry/registry.ts"
import { variantIds } from "../../registry/variants.ts"

const root = fileURLToPath(new URL("../..", import.meta.url))
const testDir = join(root, "tests", "parity")
const out = join(root, "tests", "results", "parity")

const all = components.map((item) => item.name).sort()
const variants = [...variantIds].sort()
const failuresOnly = process.argv.includes("--failures-only")
const only = process.argv.slice(2).filter((arg) => !arg.startsWith("-"))
const unknown = only.filter((name) => !all.includes(name) && !variants.includes(name))
if (unknown.length) throw new Error(`Unknown component or variant: ${unknown.join(", ")}`)
const names = only.length
  ? [...all, ...variants].filter((name) => only.includes(name) || only.includes(name.split("/")[0])).sort()
  : [...all, ...variants].sort()
for (const framework of FRAMEWORKS) {
  const dir = `registry/${framework}/examples`
  const examples = readdirSync(join(root, dir))
    .filter((file) => file.endsWith(".tsx"))
    .map((file) => file.slice(0, -4))
  const missing = all.filter((name) => !examples.includes(name))
  const extra = examples.filter((name) => !all.includes(name))
  if (missing.length || extra.length)
    throw new Error(`${dir}: missing [${missing.join(", ")}], unregistered [${extra.join(", ")}]`)
  const variantDir = join(root, `registry/${framework}/variants`)
  const files = existsSync(variantDir)
    ? readdirSync(variantDir).flatMap((component) =>
        readdirSync(join(variantDir, component))
          .filter((file) => file.endsWith(".tsx"))
          .map((file) => `${component}/${file.slice(0, -4)}`),
      )
    : []
  const missingVariants = variants.filter((name) => !files.includes(name))
  const extraVariants = files.filter((name) => !variants.includes(name))
  if (missingVariants.length || extraVariants.length)
    throw new Error(
      `registry/${framework}/variants: missing [${missingVariants.join(", ")}], unregistered [${extraVariants.join(", ")}]`,
    )
}

await buildParity(names)

const types: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
}
const dist = join(testDir, "dist")
const server = createServer((req, res) => {
  const path = join(dist, decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname))
  if (!path.startsWith(dist) || !existsSync(path) || !statSync(path).isFile()) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" })
  createReadStream(path).pipe(res)
})
await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })

type Capture = { dom: string; agent: string; errors: string[] }

function serialize(selector: string) {
  const ids = new Map<string, string>()
  const ID_ATTRS = new Set([
    "id",
    "for",
    "aria-controls",
    "aria-labelledby",
    "aria-describedby",
    "aria-owns",
    "aria-activedescendant",
    "aria-details",
    "aria-errormessage",
    "popovertarget",
    "form",
    "list",
  ])
  const SKIP = new Set(["SCRIPT", "STYLE", "LINK", "NOSCRIPT"])
  const renameIds = (value: string) =>
    value
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => {
        if (!ids.has(id)) ids.set(id, `#${ids.size}`)
        return ids.get(id)
      })
      .join(" ")
  const lines: string[] = []
  const walk = (el: Element, depth: number) => {
    if (SKIP.has(el.tagName)) return
    const pad = "  ".repeat(depth)
    const isField = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
    const attrs = [...el.attributes]
      .filter((a) => a.name !== "style" && !(isField && a.name === "value"))
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
      .map((a) => {
        const svgRef =
          el.namespaceURI === "http://www.w3.org/2000/svg" &&
          (a.name === "href" || a.name === "xlink:href") &&
          a.value.startsWith("#")
        const value = ID_ATTRS.has(a.name) ? renameIds(a.value) : svgRef ? renameIds(a.value.slice(1)) : a.value
        return `${a.name}="${value}"`
      })
    const style = (el as HTMLElement).style
    if (style?.length)
      attrs.push(
        `style="${[...style]
          .sort()
          .map((p) => `${p}:${style.getPropertyValue(p)}`)
          .join(";")}"`,
      )
    if (isField) attrs.push(`.value="${el.value}"`)
    lines.push(`${pad}<${el.tagName.toLowerCase()}${attrs.length ? " " + attrs.sort().join(" ") : ""}>`)
    let text = ""
    const flush = () => {
      const t = text.replace(/\s+/g, " ").trim()
      if (t) lines.push(`${pad}  ${JSON.stringify(t)}`)
      text = ""
    }
    for (const child of isField ? [] : el.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) text += child.textContent
      else if (child.nodeType === Node.ELEMENT_NODE) {
        flush()
        walk(child as Element, depth + 1)
      }
    }
    flush()
  }
  for (const el of document.querySelectorAll(selector)) walk(el, 0)
  return lines.join("\n")
}

function agentView() {
  const strip = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(strip)
      : v && typeof v === "object"
        ? Object.fromEntries(
            Object.entries(v)
              .filter(([k]) => k !== "ref" && k !== "id")
              .map(([k, x]) => [k, strip(x)]),
          )
        : v
  const agent = (window as unknown as { agent: { snapshot(): unknown } }).agent
  return JSON.stringify(strip(agent.snapshot()), null, 1)
}

type Announcing = { pendingAnnouncements: Set<Node> }

function trackAnnouncements() {
  const pending = new Set<Node>()
  ;(window as unknown as Announcing).pendingAnnouncements = pending
  const native = Object.getOwnPropertyDescriptor(Node.prototype, "textContent")!
  Object.defineProperty(Node.prototype, "textContent", {
    configurable: true,
    enumerable: true,
    get(this: Node) {
      return native.get!.call(this)
    },
    set(this: Node, value: string | null) {
      if (this instanceof HTMLElement && this.hasAttribute("data-ui-sdk-announcer")) {
        if (value) pending.delete(this)
        else pending.add(this)
      }
      native.set!.call(this, value)
    },
  })
}

async function capture(page: Page, scope: string, errors: string[], settle = true): Promise<Capture> {
  await page.evaluate(() => document.fonts.ready)
  if (settle) {
    await page.evaluate(async () => {
      const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      for (let round = 0; round < 10; round++) {
        const pending = document
          .getAnimations()
          .filter(
            (animation) =>
              animation.timeline instanceof DocumentTimeline &&
              animation.playState === "running" &&
              Number.isFinite(animation.effect?.getComputedTiming().endTime),
          )
        if (!pending.length) break
        for (const animation of pending) animation.finish()
        await frame()
      }
      await frame()
      await frame()
    })
    await page.waitForFunction(() => !(window as unknown as Announcing).pendingAnnouncements.size)
    await page.waitForFunction(() => {
      const grid = document.querySelector('[data-slot="work-grid"]')
      if (grid) {
        const rect = grid.getBoundingClientRect()
        const visible = rect.bottom >= 0 && rect.top <= innerHeight && rect.right >= 0 && rect.left <= innerWidth
        if (visible === grid.hasAttribute("data-offscreen")) return false
      }
      const panels = document.querySelectorAll<HTMLElement>(
        '[data-slot="accordion-panel"], [data-slot="collapsible-panel"]',
      )
      return Array.from(panels).every((panel) => {
        if (panel.hasAttribute("data-ending-style")) return false
        if (!panel.hasAttribute("data-open")) return true
        return panel.style.getPropertyValue(`--${panel.dataset.slot}-height`) === "auto"
      })
    })
  }
  return {
    dom: await page.evaluate(serialize, scope),
    agent: await page.evaluate(agentView),
    errors: [...errors],
  }
}

async function open(page: Page, name: string) {
  const section = page.locator(`[data-example="${name}"]`)
  const block = getItem(name)?.block
  if (name === "textured-progress") {
    const slider = section.getByRole("slider", { name: "Progress amount" })
    const bars = section.getByRole("progressbar")
    const checkValue = async (value: number) => {
      assert.equal(await bars.count(), 3)
      for (const label of ["Bands", "Grain", "Liquid"]) {
        assert.equal(
          await section.getByRole("progressbar", { name: label }).getAttribute("aria-valuenow"),
          String(value),
        )
      }
    }
    await checkValue(55)
    await slider.press("Home")
    await checkValue(0)
    await slider.press("End")
    await checkValue(100)
    await slider.press("ArrowLeft")
    await checkValue(99)
    const heads = section.getByRole("button", { name: "Animate progress heads" })
    await heads.press("Space")
    assert.equal(await heads.getAttribute("aria-pressed"), "false")
    await heads.press("Space")
    assert.equal(await heads.getAttribute("aria-pressed"), "true")
  }
  if (block?.steps.length) {
    const result = await page.evaluate(async (steps) => {
      const agent = (
        window as unknown as {
          agent: {
            act(input: {
              steps: { ref: string; action: string; args?: unknown[] }[]
            }): Promise<{ ok: boolean; error?: { message: string } }>
          }
        }
      ).agent
      return agent.act({ steps })
    }, block.steps)
    assert.ok(result.ok, `${name}: ${result.error?.message}`)
    if (name === "agent-composer") {
      await section.locator('[data-slot="status-indicator"][data-status="success"]').waitFor()
    }
    if (name === "mosaic-reveal") {
      await section.locator('[data-slot="mosaic-reveal"][data-state="ready"]').waitFor()
    }
    if (name === "prompt-library") {
      assert.equal(
        await section.getByRole("textbox", { name: "Draft message" }).inputValue(),
        "Review the proposed change. Flag correctness, edge cases and regressions. Suggest concise fixes with examples.",
      )
    }
    if (name === "feedback-roadmap") {
      await section.locator('[data-id="csv"][data-votes="24"][data-voted]').waitFor()
      assert.equal(await section.locator('[data-slot="feedback-roadmap"]').getAttribute("data-sort"), "recent")
      assert.equal(
        await section.locator('[data-slot="feedback-roadmap-request"]').first().getAttribute("data-id"),
        "csv",
      )
    }
    return true
  }
  switch (name) {
    case "avatar/collaborators": {
      const minh = section.getByRole("button", { name: "Follow Minh Tran, Away", exact: true })
      await minh.press("Space")
      assert.equal(await minh.getAttribute("aria-pressed"), "true")
      const overflow = section.getByRole("button", { name: "Show 2 more collaborators", exact: true })
      await overflow.press("Enter")
      const soren = page.getByRole("button", { name: "Follow Soren Kim, Online", exact: true })
      await soren.waitFor()
      assert.ok(await page.getByRole("button", { name: "Follow Isla Chen, Offline", exact: true }).isDisabled())
      await soren.press("Enter")
      await soren.waitFor({ state: "hidden" })
      assert.equal(
        await section.locator("[data-sd-collaborator-following]").textContent(),
        "Following Soren Kim · Online",
      )
      return true
    }
    case "execution-inspector/parallel-agents": {
      const span = section.getByRole("button", { name: "Read source files (Research agent)" })
      await span.press("Enter")
      assert.equal(await span.getAttribute("aria-pressed"), "true")
      assert.equal(await section.locator("[data-block-inspector] h3").textContent(), "Read source files")
      return true
    }
    case "context-usage-meter/compaction": {
      assert.equal(
        await section.getByRole("meter", { name: "Before compaction" }).getAttribute("aria-valuenow"),
        "112000",
      )
      assert.equal(
        await section.getByRole("meter", { name: "After compaction" }).getAttribute("aria-valuenow"),
        "50000",
      )
      assert.equal(await section.locator("[data-sd-context-change]").textContent(), "62K tokens released")
      return false
    }
    case "flicker-grid/halftone-artwork": {
      await section.getByRole("button", { name: "Pause halftone" }).press("Space")
      assert.equal(await section.locator('[data-slot="flicker-grid"]').getAttribute("data-paused"), "")
      await section.getByRole("button", { name: "Play halftone" }).waitFor()
      return true
    }
    case "stepper":
      await section.getByRole("button", { name: "Continue to Workspace" }).click()
      await section.getByRole("button", { name: "Step 1: Account, completed" }).waitFor()
      assert.equal(
        await section.getByRole("button", { name: "Step 2: Workspace" }).getAttribute("aria-current"),
        "step",
      )
      return true
    case "radial-menu":
      await section.getByRole("button", { name: "Quick actions" }).click()
      await section.getByRole("button", { name: "Share" }).click()
      await section.getByText("Last action: Share").waitFor()
      await section.getByRole("button", { name: "Quick actions" }).click()
      return true
    case "bento-grid": {
      const tiles = section.locator('[data-slot="bento-tile"]')
      const workers = section.locator('[data-bento-id="workers"]')
      await workers.locator('[data-slot="bento-tile-body"] > div').evaluate((el) => {
        el.style.width = "480px"
      })
      await section.locator('[data-bento-id="workers"][data-shape="wide"]').waitFor()
      await workers.locator('[data-slot="bento-tile-body"] > div').evaluate((el) => {
        el.style.removeProperty("width")
      })
      for (const [filter, count] of [
        ["All", 6],
        ["Core", 4],
        ["Signals", 3],
        ["All", 6],
      ] as const) {
        await section.getByRole("button", { name: filter, exact: true }).click()
        assert.equal(await tiles.count(), count)
      }
      await section.getByRole("button", { name: "Toggle timeline" }).click()
      assert.equal(await tiles.count(), 5)
      assert.equal(await section.locator('[data-bento-id="activity"]').count(), 0)
      return true
    }
    case "copy-button": {
      const button = section.getByRole("button", { name: "Copy command" })
      await button.click()
      await section.locator('[data-slot="copy-button"][data-state="copied"]').waitFor()
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "pnpm install")
      await page.evaluate(() => navigator.clipboard.writeText(""))
      await page.evaluate(() => {
        Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined })
        Object.defineProperty(document, "execCommand", {
          configurable: true,
          value: () => {
            throw new Error("Copy denied")
          },
        })
      })
      await button.click()
      await section.locator('[data-slot="copy-button"][data-state="error"]').waitFor()
      assert.equal(await page.locator("body > textarea").count(), 0)
      assert.ok(await button.evaluate((el) => el === document.activeElement))
      await page.evaluate(() => Reflect.deleteProperty(document, "execCommand"))
      await button.click()
      await section.locator('[data-slot="copy-button"][data-state="copied"]').waitFor()
      await page.evaluate(() => Reflect.deleteProperty(navigator, "clipboard"))
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "pnpm install")
      return true
    }
    case "fuse-undo-button": {
      const root = section.locator('[data-slot="fuse-undo-button"]')
      const trigger = root.getByRole("button").first()
      await trigger.click()
      assert.equal(await root.getAttribute("data-state"), "armed")
      await trigger.press("Escape")
      assert.equal(await root.getAttribute("data-state"), "idle")
      await section.getByText("Archive cancelled").waitFor()
      await trigger.click()
      await trigger.click()
      assert.equal(await root.getAttribute("data-state"), "idle")
      await trigger.click()
      await root.getByRole("button", { name: "Confirm now" }).click()
      await section.getByText("Workspace archived").waitFor()
      assert.equal(await root.getAttribute("data-state"), "committed")
      return true
    }
    case "stateful-button": {
      const button = section.getByRole("button", { name: "Deploy release" })
      const box = await button.boundingBox()
      await button.click()
      assert.equal(await button.getAttribute("data-state"), "loading")
      assert.deepEqual(await button.boundingBox(), box)
      await section.getByRole("button", { name: "Error" }).click()
      assert.equal(await button.getAttribute("data-state"), "error")
      await section.getByRole("button", { name: "Success" }).click()
      assert.equal(await button.getAttribute("data-state"), "success")
      assert.deepEqual(await button.boundingBox(), box)
      return true
    }
    case "magnetic-action": {
      const button = section.getByRole("button", { name: "Save" })
      await page.emulateMedia({ reducedMotion: "no-preference" })
      const box = (await button.boundingBox())!
      await button.hover({ position: { x: 4, y: 4 } })
      const frames = await button.evaluate(async (el) => {
        const result = []
        for (let i = 0; i < 8; i++) {
          await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
          const rect = el.getBoundingClientRect()
          result.push({ x: rect.x, y: rect.y, width: rect.width, height: rect.height })
        }
        return result
      })
      assert.ok(
        frames.every((frame) => JSON.stringify(frame) === JSON.stringify(box)),
        "Magnetic plate must not move the hit target",
      )
      assert.notEqual(
        await button.locator("[data-sd-magnetic-surface]").evaluate((el) => getComputedStyle(el).transform),
        "none",
      )
      await button.click()
      await section.getByText("Saved", { exact: true }).waitFor()
      await page.mouse.move(0, 0)
      await page.emulateMedia({ reducedMotion: "reduce" })
      return true
    }
    case "rotation-dial": {
      const dial = section.getByRole("slider", { name: "Artwork rotation" })
      const box = (await dial.boundingBox())!
      await page.mouse.move(box.x + box.width / 2, box.y + box.height - 12)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width - 12, box.y + box.height / 2, { steps: 6 })
      await page.mouse.up()
      assert.equal(await dial.getAttribute("aria-valuetext"), "90°")
      await dial.press("Home")
      await dial.press("ArrowLeft")
      assert.equal(await dial.getAttribute("aria-valuenow"), "359")
      await dial.press("PageUp")
      assert.equal(await dial.getAttribute("aria-valuenow"), "14")
      assert.deepEqual(await dial.boundingBox(), box)
      return true
    }
    case "hover-card/time-zones": {
      const trigger = section.getByRole("button", { name: "Review at 18:00 UTC" })
      await page.keyboard.press("Tab")
      assert.equal(await trigger.evaluate((el) => el === document.activeElement), true)
      const card = page.locator('[data-slot="hover-card-content"]')
      await card.getByText("Tue 19 Jan, 03:00").waitFor()
      await page.keyboard.press("Escape")
      await card.waitFor({ state: "hidden" })
      await trigger.click()
      await card.getByText("Mon 18 Jan, 18:00").waitFor()
      return true
    }
    case "slide-to-confirm": {
      const rail = section.getByRole("slider", { name: "Slide to publish release" })
      const thumb = rail.locator("[data-sd-slide-thumb]")
      const box = (await rail.boundingBox())!
      const start = (await thumb.boundingBox())!
      const x = start.x + start.width / 2,
        y = start.y + start.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + box.width / 4, y, { steps: 8 })
      await page.mouse.up()
      assert.equal(await rail.getAttribute("aria-valuenow"), "0")
      await rail.press("ArrowRight")
      assert.equal(await rail.getAttribute("aria-valuenow"), "20")
      await rail.press("Escape")
      assert.equal(await rail.getAttribute("aria-valuenow"), "0")
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width - 8, y, { steps: 12 })
      await page.mouse.up()
      assert.equal(await rail.getAttribute("data-state"), "confirmed")
      await section.getByText("Release published").waitFor()
      await rail.press("Escape")
      await section.getByText("Release pending").waitFor()
      await rail.press("End")
      await section.getByText("Release published").waitFor()
      return true
    }
    case "floating-dock": {
      const overview = section.getByRole("button", { name: "Overview" })
      const files = section.getByRole("button", { name: "Files" })
      const overviewBox = await overview.boundingBox()
      const filesBox = await files.boundingBox()
      const overviewLabel = overview.locator("[data-sd-dock-label]")
      await overview.hover()
      await overviewLabel.evaluate(async (el) => {
        void getComputedStyle(el).opacity
        await Promise.allSettled(el.getAnimations().map((animation) => animation.finished))
      })
      assert.equal(await overviewLabel.evaluate((el) => getComputedStyle(el).opacity), "1")
      await files.hover()
      await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
      assert.equal(
        await overviewLabel.evaluate((el) => getComputedStyle(el).opacity),
        "0",
        "Outgoing dock label must not overlap the new label",
      )
      assert.deepEqual(await overview.boundingBox(), overviewBox)
      assert.deepEqual(await files.boundingBox(), filesBox)
      await page.mouse.move(0, 0)
      await overview.focus()
      await page.keyboard.press("ArrowRight")
      assert.equal(await files.getAttribute("tabindex"), "0")
      assert.ok(await files.evaluate((el) => document.activeElement === el))
      await page.keyboard.press("Enter")
      assert.equal(await files.getAttribute("aria-pressed"), "true")
      return true
    }
    case "disclosure-pill": {
      const trigger = section.locator("[data-sd-disclosure-trigger]")
      await trigger.click()
      await section.getByRole("button", { name: "Active", exact: true }).click()
      assert.match(await trigger.innerText(), /Active/)
      return true
    }
    case "segmented-control": {
      const choice = section.getByRole("radio", { name: "Activity" })
      await choice.click()
      assert.equal(await choice.getAttribute("aria-checked"), "true")
      await choice.press("ArrowRight")
      await section.getByText("Notifications enabled").waitFor()
      return true
    }
    case "rating": {
      const half = section.getByRole("radio", { name: "3.5 stars", exact: true })
      await half.click()
      await section.getByText("3.5 / 5", { exact: true }).waitFor()
      return true
    }
    case "elastic-slider": {
      const slider = section.getByRole("slider", { name: "Export quality" })
      await slider.focus()
      await slider.press("ArrowRight")
      await section.getByText("71%", { exact: true }).waitFor()
      const rail = section.locator('[data-slot="slider-track"]')
      const box = (await rail.boundingBox())!
      await page.mouse.move(box.x + box.width * 0.71, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width + 48, box.y + box.height / 2, { steps: 3 })
      await section.getByText("100%", { exact: true }).waitFor()
      assert.equal(
        await section
          .locator('[data-slot="elastic-slider"]')
          .evaluate((el) => Number.parseFloat((el as HTMLElement).style.getPropertyValue("--sd-elastic-shift")) > 0),
        true,
      )
      await page.mouse.up()
      assert.equal(
        await section
          .locator('[data-slot="elastic-slider"]')
          .evaluate((el) => (el as HTMLElement).style.getPropertyValue("--sd-elastic-shift")),
        "0px",
      )
      return true
    }
    case "number-input/scrub": {
      const field = section.getByRole("textbox", { name: "Radius" })
      await field.fill("18")
      await field.press("Enter")
      assert.equal(await field.inputValue(), "18")
      await field.press("ArrowUp")
      assert.equal(await field.inputValue(), "19")
      const label = section.locator('[data-slot="number-input-scrub-area"]').filter({ hasText: "Radius" })
      const box = (await label.boundingBox())!
      await page.mouse.move(box.x + 4, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(box.x + 20, box.y + box.height / 2, { steps: 4 })
      await page.mouse.up()
      assert.ok(Number(await field.inputValue()) > 19, "Scrubbing right must increase the value")
      return true
    }
    case "number-input/stepper": {
      const field = section.getByRole("textbox", { name: "Seats" })
      await section.getByRole("button", { name: "Add a seat" }).click()
      assert.equal(await field.inputValue(), "4")
      await field.press("ArrowDown")
      assert.equal(await field.inputValue(), "3")
      await field.press("End")
      assert.equal(await field.inputValue(), "20")
      await section.getByText("$240.00").first().waitFor({ state: "attached" })
      return true
    }
    case "toolbar": {
      const bold = section.getByRole("button", { name: "Bold" })
      await bold.focus()
      await page.keyboard.press("ArrowRight")
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Italic")
      await page.keyboard.press("Space")
      await section.getByText("Bold, Italic · left aligned").waitFor()
      return true
    }
    case "pagination":
      await section.getByRole("button", { name: "Next page" }).click()
      await section.getByText("Showing 31–40 of 120").waitFor()
      return true
    case "hover-card":
      await page.keyboard.press("Tab")
      assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), "Alex Morgan")
      await page.locator('[data-slot="hover-card-content"]').waitFor()
      return true
    case "navigation-rail":
      await section.getByRole("button", { name: "Primitives" }).focus()
      await page.keyboard.press("ArrowRight")
      assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), "Motion")
      await page.keyboard.press("Enter")
      await page.getByRole("link", { name: "Springs" }).waitFor()
      return true
    case "breadcrumb-trail":
      await section.getByRole("button", { name: "Show hidden path segments" }).click()
      await page.getByRole("menuitem", { name: "Design System" }).waitFor()
      return true
    case "reorder-list": {
      await section.getByRole("checkbox", { name: "Run tests" }).press("Alt+ArrowUp")
      assert.equal(await section.locator('[data-slot="reorder-list-item"]').first().getAttribute("data-id"), "test")
      await section.getByRole("checkbox", { name: "Run tests" }).click()
      assert.equal(await section.getByRole("checkbox", { name: "Run tests" }).getAttribute("aria-checked"), "true")
      return true
    }
    case "progress-ring":
      await section.getByRole("button", { name: "+15%" }).click()
      assert.equal(
        await section.getByRole("progressbar", { name: "Release progress" }).getAttribute("aria-valuenow"),
        "50",
      )
      return true
    case "collapsible-stack":
      await section.getByRole("button", { name: "Expand" }).click()
      await section.getByRole("button", { name: "Dismiss: Build completed" }).click()
      assert.equal(await section.locator('[data-slot="collapsible-stack-item"]').count(), 3)
      await section.getByRole("button", { name: "Clear all" }).click()
      await section.getByText("All caught up").waitFor()
      await section.getByRole("button", { name: "Restore" }).click()
      assert.equal(await section.locator('[data-slot="collapsible-stack-item"]').count(), 4)
      return true
    case "reaction-bar":
      await section.getByRole("button", { name: "Like" }).click()
      assert.equal(await section.getByRole("button", { name: "Like" }).getAttribute("aria-pressed"), "true")
      await section.getByRole("button", { name: "Add reaction" }).click()
      await page.getByRole("button", { name: "Star", exact: true }).click()
      assert.equal(await section.getByRole("button", { name: "Star" }).getAttribute("aria-pressed"), "true")
      return true
    case "inline-confirm":
      await section.getByRole("button", { name: "Revoke API token" }).click()
      await section.getByRole("button", { name: "Cancel" }).press("Escape")
      await section.getByRole("button", { name: "Revoke API token" }).click()
      await section.getByRole("button", { name: "Confirm", exact: true }).click()
      await section.getByText("Token revoked").waitFor()
      return true
    case "animated-number":
      await section.getByRole("button", { name: "Add tokens" }).click()
      await section.getByText("1,385", { exact: true }).waitFor({ state: "attached" })
      return true
    case "hold-to-confirm": {
      const button = section.locator('[data-slot="hold-to-confirm"]')
      await button.click({ delay: 80 })
      assert.equal(await button.getAttribute("data-state"), "idle", "Short press must not confirm")
      await button.focus()
      await page.keyboard.down("Space")
      await page.waitForTimeout(100)
      await page.keyboard.up("Space")
      assert.equal(await button.getAttribute("data-state"), "idle", "Short key hold must not confirm")
      await button.click({ delay: 1000 })
      assert.equal(await button.getAttribute("data-state"), "confirmed", "Long hold must confirm")
      await section.getByText("Archived in this demo · 1").waitFor()
      await button.focus()
      await page.keyboard.down("Space")
      await page.waitForTimeout(1000)
      await page.keyboard.up("Space")
      await section.getByText("Archived in this demo · 2").waitFor()
      assert.equal(await button.getAttribute("data-state"), "confirmed", "Long key hold must confirm")
      return true
    }
    case "inline-editable-text": {
      const input = section.getByRole("textbox", { name: "Project title" })
      await input.fill("Discard this edit")
      await input.press("Escape")
      assert.equal(await input.inputValue(), "Untitled project")
      await input.fill("Launch notes")
      await input.press("Enter")
      assert.equal(await section.locator("[data-sd-inline-announcement]").textContent(), "Saved: Launch notes")
      return true
    }
    case "effort-selector":
      await section.getByRole("radio", { name: "Deep" }).click()
      assert.equal(await section.getByRole("radio", { name: "Deep" }).getAttribute("aria-checked"), "true")
      return true
    case "multi-select-tags":
      await section.locator('[data-slot="select-trigger"]').click()
      await page.getByRole("option", { name: "Frontend" }).click()
      await section.locator("[data-sd-tag]").filter({ hasText: "Frontend" }).waitFor()
      return true
    case "upload-progress-card":
      await section.getByRole("button", { name: "Cancel upload" }).click()
      await section.getByText("Canceled", { exact: false }).first().waitFor()
      await section.getByRole("button", { name: "Retry upload" }).waitFor()
      return true
    case "command":
      await section.locator('[data-slot="command-input"]').fill("settings")
      return true
    case "token-input": {
      const editor = section.locator('[data-slot="token-input-editor"]')
      await editor.focus()
      await editor.press("Control+End")
      await page.keyboard.insertText("@")
      await page.locator('[data-slot="trigger-menu-content"]').waitFor({ state: "visible" })
      return true
    }
    case "file-input":
      await section
        .locator('input[type="file"]')
        .setInputFiles([{ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("Sample notes") }])
      return true
    case "waterfall":
      await section.locator('[data-slot="waterfall-indicator"]').first().click()
      return true
    case "timeline":
      await section.locator('[data-slot="timeline-item"][data-current]').focus()
      await page.keyboard.press("ArrowUp")
      return true
    case "resizable": {
      const handle = section.locator('[data-slot="resizable-handle"]')
      await handle.focus()
      await handle.press("ArrowRight")
      return true
    }
    case "tree":
      await section.getByText("docs", { exact: true }).click()
      return true
    case "number-input":
      await section.getByRole("button", { name: "Increase budget" }).click()
      return true
    case "tag-input": {
      const input = section.getByRole("textbox", { name: "Release labels" })
      const tags = section.locator('[data-slot="tag-input-chip"] > span')
      await input.fill("  docs  ")
      await input.press("Enter")
      await input.fill("docs")
      await input.press(",")
      assert.deepEqual(await tags.allTextContents(), ["motion", "tokens", "docs"])
      await input.press("Backspace")
      assert.deepEqual(await tags.allTextContents(), ["motion", "tokens"])
      for (const tag of ["docs", "release", "testing", "design"]) {
        await input.fill(tag)
        await input.press(",")
      }
      assert.equal(await input.getAttribute("readonly"), "")
      assert.equal(await tags.count(), 6)
      await section.getByRole("button", { name: "Remove tokens" }).click()
      assert.deepEqual(await tags.allTextContents(), ["motion", "docs", "release", "testing", "design"])
      return true
    }
    case "time-input": {
      const hour = section.locator('[data-slot="time-input-segment"][data-type="hour"]')
      await hour.press("ArrowUp")
      await section.getByText("10:30", { exact: true }).waitFor()
      return true
    }
    case "date-input": {
      const day = section.locator('[data-slot="date-input-segment"][data-type="day"]')
      await day.press("ArrowUp")
      await section.getByText("2026-06-16", { exact: true }).waitFor()
      return true
    }
    case "password-strength": {
      const field = section.locator('[data-slot="password-input-control"]')
      await field.fill("Sample-only1!")
      await section.getByText("4 / 4 · Strong", { exact: true }).waitFor()
      assert.equal(await section.locator('[data-slot="password-strength-requirements"] [data-met]').count(), 4)
      await section.getByRole("button", { name: "Show password" }).click()
      return true
    }
    case "inline-search": {
      const title = section.getByText("Releases", { exact: true })
      const before = await title.boundingBox()
      await page.keyboard.press("/")
      const input = section.getByRole("searchbox", { name: "release items" })
      await input.waitFor()
      assert.deepEqual(await title.boundingBox(), before, "Search expansion must not move adjacent controls")
      await input.fill("motion")
      await section.getByText("3 / 6", { exact: true }).waitFor()
      await input.press("Escape")
      await section.getByRole("button", { name: "Open release items" }).waitFor()
      assert.equal(await section.locator("li").count(), 6)
      await section.getByRole("button", { name: "Open release items" }).click()
      await input.fill("motion")
      await section.getByText("3 / 6", { exact: true }).waitFor()
      return true
    }
    case "date-picker": {
      await section.locator('[data-slot="date-picker-trigger"]').click()
      const row = page.locator('[data-slot="calendar-week"]').first()
      await row.waitFor({ state: "visible" })
      const cells = await row.locator('[data-slot="calendar-day"]').evaluateAll((days) =>
        days.map((day) => {
          const rect = day.getBoundingClientRect()
          return { x: rect.x, y: rect.y }
        }),
      )
      assert.equal(cells.length, 7)
      assert.ok(
        cells.every((cell) => cell.y === cells[0].y),
        "Calendar cells must occupy one week row",
      )
      assert.equal(new Set(cells.map((cell) => cell.x)).size, 7)
      return true
    }
    case "password-input":
      await section.locator('[data-slot="password-input-control"]').fill("sample-only")
      await section.getByRole("button", { name: "Show password" }).click()
      return true
    case "otp-input":
      await section.locator('[data-slot="otp-input-control"]').fill("123456")
      return true
    case "plan": {
      await section.getByRole("button", { name: "Move down: Reproduce the expired-session bug" }).click()
      await section.getByRole("button", { name: "Remove: Note the change in the changelog" }).click()
      await page.waitForTimeout(400)
      const titles = await section.locator("[data-sd-plan-title]").allTextContents()
      assert.deepEqual(titles, [
        "Refresh the token before it expires",
        "Reproduce the expired-session bug",
        "Add a regression test",
      ])
      await section.getByRole("button", { name: "Restore 1" }).waitFor()
      return true
    }
    case "approval-request":
      await section.getByRole("button", { name: "Deny: Push 3 commits to main" }).click()
      await section.getByText("Denied", { exact: true }).waitFor()
      await section.getByRole("checkbox", { name: "Edit CHANGELOG.md" }).click()
      return true
    case "prompt-composer": {
      const field = section.getByRole("textbox", { name: "Message" })
      await field.fill("Add a test for the idle timeout")
      await field.press("Enter")
      assert.equal(await field.inputValue(), "")
      const stop = section.getByRole("button", { name: "Stop" })
      await stop.waitFor()
      await field.press("Enter")
      assert.ok(await stop.isVisible(), "Submitting an empty draft must not stop the run")
      return true
    }
    case "diff-review":
      await section.getByRole("button", { name: "Discard: src/auth/session.test.ts #1" }).click()
      await section
        .getByText("1 files, 5 additions, 2 deletions, 1 pending", { exact: false })
        .waitFor({ state: "attached" })
      return true
    case "message":
      await section.getByRole("button", { name: "Previous version" }).click()
      await section.getByText("Version 1 of 2").waitFor({ state: "attached" })
      return true
    case "conversation":
      await section.locator("[data-sd-conversation-viewport]").evaluate((el) => {
        el.scrollTop = 0
      })
      await section.locator('[data-slot="conversation"]:not([data-pinned])').waitFor()
      return true
    case "question-card":
      await section.getByText("Canary, then everyone").click()
      await section.getByRole("button", { name: "Send answer" }).click()
      await section.getByText("Sent to the agent: canary").waitFor()
      return true
    case "terminal":
      await section.getByRole("button", { name: /earlier lines/ }).click()
      return true
    case "action-log":
      await section.getByRole("button", { name: "Undo: Pushed 3 commits" }).click()
      await section.getByText("Undone").waitFor()
      return true
    case "suggestions":
      await section.getByRole("button", { name: "Open a pull request" }).click()
      await section.getByText("Sent: Open a pull request").waitFor()
      return true
  }
  if (name === "toast" || name.startsWith("toast/")) {
    await section.getByRole("button").first().click()
    if (name === "toast") {
      await page
        .locator('[data-ui-sdk-announcer][aria-live="polite"]')
        .filter({ hasText: "Deployed Apollo. Live at apollo.sodium.dev" })
        .waitFor({ state: "attached" })
    }
    return true
  }
  if (name === "navbar" || name.startsWith("navbar/")) {
    await section.locator('[data-slot$="-trigger"]:visible').first().click()
    return true
  }
  const trigger = section.locator('[data-slot$="-trigger"]').first()
  if (!(await trigger.count())) return false
  if (name === "tooltip") await trigger.focus()
  else await trigger.click()
  return true
}

async function checkUpdates(page: Page, fw: Framework, name: string) {
  if (!updateCases.has(name)) return
  if (name === "local-time") await page.clock.install({ time: new Date("2026-01-01T00:00:01Z") })
  await page.goto(`${base}/${fw}/index.html?only=updates`)
  const update = page.getByRole("button", { name: "Update props" })
  const log = page.locator("output")
  if (name === "approval-request") {
    await page.getByRole("checkbox", { name: "Always allow" }).click()
    const first = page.getByRole("checkbox", { name: "Edit A" })
    await first.click()
    await update.click()
    await page.getByRole("checkbox", { name: "Edit C" }).waitFor({ state: "detached" })
    assert.equal(await first.isChecked(), false, `${fw}: preserve unchecked actions when the batch changes`)
    assert.equal(
      await page.getByRole("checkbox", { name: "Edit D" }).isChecked(),
      false,
      `${fw}: new actions need consent`,
    )
    await page.getByRole("button", { name: "Approve selected" }).click()
    await page.getByText("Approved 1 of 3").waitFor()
    assert.equal(await log.textContent(), "b", `${fw}: only approve visible checked actions`)
    await page.getByRole("button", { name: "Hold to approve" }).focus()
    await page.keyboard.down("Space")
    await page.locator('[data-tier="destructive"][data-decision="approved"]').waitFor()
    await page.keyboard.up("Space")
    assert.equal(await log.textContent(), "b|approved always=false", `${fw}: destructive approvals are single use`)
    assert.equal(await page.getByText("Always allowed").count(), 0)
  } else if (name === "question-card") {
    await page.getByText("Other", { exact: true }).click()
    const input = page.getByRole("textbox", { name: "Your answer" })
    await input.fill("custom")
    await input.press("Enter")
    await page.getByText("Answered", { exact: true }).waitFor()
    await input.press("Enter")
    assert.equal(await log.textContent(), "custom", `${fw}: Enter must not resubmit a completed answer`)
  } else if (name === "theme-switch") {
    await page.getByRole("radio", { name: "Dark" }).click()
    await log.getByText("dark", { exact: true }).waitFor()
    assert.equal(await page.getByRole("radio", { name: "Light" }).isChecked(), true)
    assert.equal(await page.locator("html").getAttribute("data-theme"), "light")
    assert.notEqual(await page.evaluate(() => localStorage.getItem("theme")), "dark")
    await update.click()
    await page.locator('html[data-theme="dark"]').waitFor()
    assert.equal(await page.evaluate(() => localStorage.getItem("theme")), "dark")
    assert.equal(await log.textContent(), "dark", `${fw}: controlled updates should not echo changes`)
  } else {
    await update.click()
    const time = page.locator("time")
    await page.waitForFunction(() => document.querySelector("time")?.dateTime.includes("T00:00:"))
    const before = await time.getAttribute("datetime")
    await page.clock.fastForward(4000)
    assert.notEqual(await time.getAttribute("datetime"), before, `${fw}: enabling seconds must start second ticks`)
  }
}

async function run(browser: Browser, fw: Framework, name: string) {
  const context = await browser.newContext({
    viewport: { width: 900, height: 700 },
    reducedMotion: "reduce",
    deviceScaleFactor: 1,
  })
  if (name.split("/")[0] === "copy-button") await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await context.addInitScript(trackAnnouncements)
  const page = await context.newPage()
  const errors: string[] = []
  page.on("pageerror", (e) => errors.push(String(e)))
  page.on(
    "console",
    (m) => m.type() === "error" && !m.text().startsWith("Failed to load resource") && errors.push(m.text()),
  )
  if (name === "progress") {
    const time = new Date("2026-01-01T00:00:00Z")
    await page.clock.install({ time })
    await page.clock.pauseAt(new Date(time.getTime() + 1000))
  }
  await page.goto(`${base}/${fw}/index.html?only=${name}`, { waitUntil: "load" })
  if (name === "progress") await page.clock.runFor(100)
  await page.locator(`[data-example="${name}"]`).waitFor({ state: "attached" })
  const closed = await capture(page, "main", errors, name !== "progress")
  const opened = (await open(page, name)) ? await capture(page, "body", errors, name !== "progress") : null
  if (name === "navbar") {
    const offset = await page.evaluate(() => {
      const pill = document.querySelector<HTMLElement>('[data-slot="navbar-pill"]')!
      const target = document.querySelector('[data-slot="navigation-menu-trigger"][data-open]')!
      return (
        target.getBoundingClientRect().left -
        pill.parentElement!.getBoundingClientRect().left -
        parseFloat(pill.style.getPropertyValue("--_pill-x"))
      )
    })
    assert.ok(Math.abs(offset) <= 1, `${fw}: open navbar pill missed its trigger by ${offset}px`)
  }
  if (name === "password-input" || name === "otp-input" || name === "password-strength") {
    assert.ok(opened?.agent.includes('"value": "[redacted]"'), `${fw}/${name}: sensitive value must be redacted`)
    assert.ok(
      !opened?.agent.includes(
        name === "password-input" ? "sample-only" : name === "password-strength" ? "Sample-only1!" : "123456",
      ),
    )
  }
  await checkUpdates(page, fw, name)
  await context.close()
  return { closed, opened }
}

function firstDiff(a: string, b: string, context = 3) {
  const la = a.split("\n")
  const lb = b.split("\n")
  const i = la.findIndex((line, i) => line !== lb[i])
  const at = i === -1 ? la.length : i
  const from = Math.max(0, at - context)
  return [
    `    at line ${at + 1}`,
    ...la.slice(from, at + context).map((l, j) => `    solid ${from + j === at ? ">" : " "} ${l}`),
    ...lb.slice(from, at + context).map((l, j) => `    react ${from + j === at ? ">" : " "} ${l}`),
  ].join("\n")
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium",
  headless: true,
})
const rows: { example: string; state: string; dom: string; agent: string; errors: string }[] = []
const details: string[] = []
let failed = false

async function compare(name: string) {
  const [solid, react] =
    name === "copy-button"
      ? [await run(browser, "solid", name), await run(browser, "react", name)]
      : await Promise.all([run(browser, "solid", name), run(browser, "react", name)])
  const results = { solid, react }
  for (const state of ["closed", "opened"] as const) {
    const s = results.solid[state]
    const r = results.react[state]
    if (!s && !r) continue
    if (!s || !r) {
      failed = true
      rows.push({ example: name, state, dom: "✗", agent: "✗", errors: "only one opened" })
      continue
    }
    const domOk = s.dom === r.dom
    const agentOk = s.agent === r.agent
    const errs = [...s.errors.map((e) => `solid: ${e}`), ...r.errors.map((e) => `react: ${e}`)]
    const mismatch = !domOk || !agentOk || errs.length > 0
    if (mismatch) failed = true
    rows.push({
      example: name,
      state,
      dom: domOk ? "✓" : "✗",
      agent: agentOk ? "✓" : "✗",
      errors: errs.length ? String(errs.length) : "",
    })
    if (failuresOnly && !mismatch) continue
    const file = `${name.replace("/", "--")}-${state}`
    if (!domOk) details.push(`${name} (${state}) DOM differs:\n${firstDiff(s.dom, r.dom)}`)
    if (!agentOk) details.push(`${name} (${state}) agent snapshot differs:\n${firstDiff(s.agent, r.agent)}`)
    if (errs.length) details.push(`${name} (${state}) errors:\n${errs.map((e) => `    ${e}`).join("\n")}`)
    writeFileSync(join(out, `${file}-solid.txt`), s.dom + "\n\n" + s.agent)
    writeFileSync(join(out, `${file}-react.txt`), r.dom + "\n\n" + r.agent)
  }
}

try {
  await caseTimings("parity").run(names, (name) => name, Math.min(3, jobLimit()), compare)
} finally {
  await browser.close()
  server.close()
}
rows.sort((a, b) => a.example.localeCompare(b.example) || a.state.localeCompare(b.state))

console.table(rows)
if (details.length) console.log("\n" + details.join("\n\n"))
console.log(failed ? "Mismatches found." : "All examples match.")
if (!failuresOnly || failed) console.log(`DOM and agent snapshots: ${out}`)
process.exit(failed ? 1 : 0)
