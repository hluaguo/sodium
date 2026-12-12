import { checkFoundations } from "./foundations.ts"
import { agentContract } from "../../sodium/registry/agents.ts"
import assert from "node:assert/strict"
import { mkdir } from "node:fs/promises"
import { availableParallelism } from "node:os"
import type { AddressInfo } from "node:net"
import { chromium, type Page } from "playwright-core"
import { preview } from "vite"
import { itemHref, components, freeBlocks, FRAMEWORK_INFO, type Framework } from "../../sodium/registry/registry.ts"

import { blockLayouts, kineticTypography, screenshotPath } from "./layouts.ts"
import { componentSelection } from "../component-selection.ts"

const { includes, shared } = componentSelection()
const server = await preview({ preview: { host: "127.0.0.1", port: 0 }, logLevel: "error" })
const base = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium",
  headless: true,
})

const stage = (page: Page) => page.locator(".stage-demo")

async function checkBlockLayout(page: Page, name: string) {
  const out = "tests/results/free-blocks"
  await mkdir(out, { recursive: true })
  for (const [width, theme] of blockLayouts(name)) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate((theme) => {
      document.documentElement.dataset.theme = theme
    }, theme)
    await page
      .waitForFunction(
        (width) => {
          const frame = document.querySelector<HTMLElement>(".stage-demo")!
          const canvas = frame.querySelector<HTMLElement>(".fit-preview-content")!
          const inset = frame.classList.contains("fit-preview-frame") ? 8 : 0
          return (
            innerWidth === width &&
            document.fonts.status === "loaded" &&
            (width >= 680 || canvas.offsetWidth === frame.clientWidth - inset)
          )
        },
        width,
        { timeout: 3000 },
      )
      .catch((cause: unknown) => {
        throw new Error(`${name}: preview did not settle at ${width}px in the ${theme} theme`, { cause })
      })
    const dimensions = await stage(page).evaluate(async (el) => {
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      const frame = el.getBoundingClientRect()
      const canvas = el.querySelector<HTMLElement>(".fit-preview-content")!
      const scale = new DOMMatrix(getComputedStyle(canvas).transform).a
      const scrollable = el.hasAttribute("data-fit-scroll") && getComputedStyle(el).overflowX === "auto"
      const scroll = scrollable ? el.scrollWidth - el.clientWidth : 0
      const offset = scrollable ? el.scrollLeft : 0
      const children = Array.from(el.querySelectorAll(".fit-preview-content > *"), (child) =>
        child.getBoundingClientRect(),
      ).filter((rect) => rect.width && rect.height)
      return {
        fits: children.every(
          (rect) =>
            rect.left >= frame.left - offset - 1 &&
            rect.right <= frame.right + scroll - offset + 1 &&
            rect.top >= frame.top - 1 &&
            rect.bottom <= frame.bottom + 1,
        ),
        scale,
        layoutWidth: canvas.offsetWidth,
        stageWidth: el.clientWidth,
        inset: el.classList.contains("fit-preview-frame") ? 8 : 0,
        page: document.documentElement.scrollWidth,
        viewport: innerWidth,
      }
    })
    assert.ok(dimensions.fits, `${name}: stage overflows at ${width}px: ${JSON.stringify(dimensions)}`)
    if (width < 680) {
      assert.ok(dimensions.scale >= 0.8, `${name}: mobile controls shrink below the readable scale floor`)
      assert.equal(
        dimensions.layoutWidth,
        dimensions.stageWidth - dimensions.inset,
        `${name}: mobile canvas must reflow`,
      )
    }
    assert.ok(dimensions.page <= dimensions.viewport, `${name}: page overflows at ${width}px`)
    await stage(page).screenshot({
      path: screenshotPath(name, width, theme),
      animations: "disabled",
      style: ".site-chrome { display: none !important; }",
    })
  }
  await page.evaluate(() => {
    document.documentElement.dataset.theme = "light"
  })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  const restingExpanded = await page.evaluate(
    () => document.querySelectorAll('.stage-demo [aria-expanded="true"]').length,
  )
  const enabled = stage(page).locator('button:not([disabled]):not([aria-disabled="true"]):not([inert]):not([inert] *)')
  const controls = kineticTypography.has(name) ? await enabled.all() : (await enabled.count()) ? [enabled.first()] : []
  for (const control of controls) {
    await control.scrollIntoViewIfNeeded()
    const before = await control.boundingBox()
    await control.hover()
    const frames = await control.evaluate(async (el) => {
      const rects: { x: number; y: number; width: number; height: number }[] = []
      for (let i = 0; i < 8; i++) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        const r = el.getBoundingClientRect()
        rects.push({ x: r.x, y: r.y, width: r.width, height: r.height })
      }
      return rects
    })
    if (before)
      for (const frame of frames) {
        assert.ok(
          Math.abs(frame.x - before.x) < 1 &&
            Math.abs(frame.y - before.y) < 1 &&
            Math.abs(frame.width - before.width) < 1 &&
            Math.abs(frame.height - before.height) < 1,
          `${name}: hovering moved or resized the hit target`,
        )
      }
  }
  await page.mouse.move(0, 0)
  await page.waitForFunction(
    (count) =>
      document.querySelectorAll('.stage-demo [aria-expanded="true"]').length <= count &&
      !document.querySelector(".stage-demo [data-ending-style]"),
    restingExpanded,
  )
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.evaluate(() => window.scrollTo(0, 0))
}

async function choose(page: Page, framework: Framework) {
  const panel = page.locator(".playground-code")
  const button = { name: FRAMEWORK_INFO[framework].label, exact: true }
  await panel.getByRole("button", button).click()
  await panel.getByRole("button", { ...button, pressed: true }).waitFor()
}

async function openPage() {
  const page = await browser.newPage({ reducedMotion: "reduce" })
  await page.route("https://api.github.com/repos/hluaguo/sodium", (route) =>
    route.fulfill({ json: { stargazers_count: 1234 } }),
  )
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) errors.push(message.text())
  })
  await page.addInitScript(() => localStorage.setItem("sodium:framework", "react"))

  return { page, errors }
}

const usesClipboard = (name: string) => name === "copy-button" || name === "code-block"

async function checkFeedbackRoadmap(page: Page) {
  const roadmap = stage(page).locator('[data-slot="feedback-roadmap"]')
  const rows = roadmap.locator('[data-slot="feedback-roadmap-request"]')
  const order = () => rows.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-id")))
  assert.deepEqual(await order(), ["views", "csv", "shortcuts", "digest"])
  const vote = roadmap.getByRole("button", { name: "Vote for Export activity to CSV", exact: true })
  const csv = roadmap.locator('[data-id="csv"]')
  const original = await vote.elementHandle()
  assert.equal(await vote.getAttribute("aria-pressed"), "false")
  assert.equal(await csv.getAttribute("data-votes"), "23")
  await vote.press("Space")
  await roadmap.locator('[data-id="csv"][data-votes="24"][data-voted]').waitFor()
  assert.deepEqual(await order(), ["csv", "views", "shortcuts", "digest"], "Tied requests keep caller order")
  assert.equal(await vote.getAttribute("aria-pressed"), "true")
  assert.ok(await vote.evaluate((node, previous) => node === previous, original), "Ranking retains the vote control")
  await page.waitForFunction(
    () => document.activeElement?.getAttribute("aria-label") === "Vote for Export activity to CSV",
  )
  await vote.press("Enter")
  await roadmap.locator('[data-id="csv"][data-votes="23"]:not([data-voted])').waitFor()
  assert.deepEqual(await order(), ["views", "csv", "shortcuts", "digest"])
  const recent = roadmap.getByRole("radio", { name: "Recent", exact: true })
  await recent.press("Space")
  assert.equal(await roadmap.getAttribute("data-sort"), "recent")
  assert.deepEqual(await order(), ["csv", "shortcuts", "views", "digest"])
  const names = await roadmap
    .locator("[data-feedback-vote]")
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label")))
  assert.equal(new Set(names).size, names.length, "Vote labels are unique")
  await original?.dispose()
}

async function checkPromptLibrary(page: Page) {
  const library = stage(page).locator('[data-slot="prompt-library"]')
  const search = library.getByRole("textbox", { name: "Search saved prompts" })
  const message = stage(page).getByRole("textbox", { name: "Draft message" })
  const rows = library.locator("[data-prompt-id]")
  assert.equal(await rows.count(), 4)
  await search.fill("review")
  assert.equal(await rows.count(), 1)
  await library.getByRole("button", { name: "Insert prompt", exact: true }).press("Enter")
  const review =
    "Review the proposed change. Flag correctness, edge cases and regressions. Suggest concise fixes with examples."
  assert.equal(await message.inputValue(), review)
  await search.fill("no-matching-prompt-xyz")
  assert.equal(await rows.count(), 0)
  assert.ok(await library.getByText("No matching prompts.", { exact: true }).isVisible())
  assert.equal(await library.getByRole("button", { name: "Insert prompt" }).count(), 0)
  await search.fill("")
  const category = await page.evaluate(() =>
    window.sodiumAgent!.act({
      steps: [{ ref: "Prompt category", action: "setValue", args: ["category:Engineering"] }],
    }),
  )
  assert.ok(category.ok)
  assert.equal(await rows.count(), 1)
  assert.equal(await rows.first().getAttribute("data-prompt-id"), "review")

  await library.getByRole("button", { name: "New prompt", exact: true }).press("Enter")
  const save = library.getByRole("button", { name: "Save prompt", exact: true })
  assert.ok(await save.isDisabled())
  const title = "Review release checklist"
  const text = "Confirm release owners and rollback steps."
  await library.getByRole("textbox", { name: "Prompt title" }).fill(title)
  await library.getByRole("textbox", { name: "New prompt category" }).fill("Planning")
  await library.getByRole("textbox", { name: "Prompt text" }).fill(text)
  await save.press("Space")
  const saved = library.getByRole("button", { name: `Preview ${title} (Planning)`, exact: true })
  await saved.waitFor()
  assert.equal(await saved.getAttribute("aria-pressed"), "true")
  assert.equal(await rows.count(), 5)
  await library.getByRole("button", { name: "Insert prompt", exact: true }).press("Enter")
  assert.equal(await message.inputValue(), `${review}\n\n${text}`)

  await library.getByRole("button", { name: "Remove prompt", exact: true }).click()
  await library.getByRole("button", { name: "Cancel removal", exact: true }).press("Enter")
  assert.equal(await rows.count(), 5, "Cancelling preserves caller data")
  await library.getByRole("button", { name: "Remove prompt", exact: true }).click()
  await library.getByRole("button", { name: "Remove saved prompt", exact: true }).press("Enter")
  await saved.waitFor({ state: "detached" })
  assert.equal(await rows.count(), 4)
  assert.equal(
    await message.inputValue(),
    `${review}\n\n${text}`,
    "Removing a saved template must not delete an inserted draft",
  )
}

async function checkMosaicReveal(page: Page) {
  const reveal = stage(page).locator('[data-slot="mosaic-reveal"]')
  const frame = reveal.locator('[data-slot="mosaic-reveal-stage"]')
  const image = reveal.locator('[data-slot="mosaic-reveal-image"]')
  const toggle = stage(page).getByRole("button", { name: "Reveal image", exact: true })
  const alt = "A monochrome mountain lake under a pale moon"
  await reveal.locator('[data-slot="mosaic-reveal-image"]').waitFor({ state: "attached" })
  await page.waitForFunction(() => {
    const image = document.querySelector<HTMLImageElement>('.stage-demo [data-slot="mosaic-reveal-image"]')
    return image?.complete && image.naturalWidth > 0
  })
  assert.equal(await reveal.getAttribute("data-state"), "loading")
  assert.equal(await frame.getAttribute("aria-busy"), "true")
  assert.equal(await image.getAttribute("aria-hidden"), "true")
  assert.equal(await reveal.getByRole("img", { name: alt }).count(), 0)

  const element = await image.elementHandle()
  const src = await image.getAttribute("src")
  const geometry = () =>
    frame.evaluate((node) => {
      const el = node as HTMLElement
      return [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]
    })
  const before = await geometry()
  await toggle.press("Enter")
  await stage(page).locator('[data-slot="mosaic-reveal"][data-state="ready"]').waitFor()
  assert.equal(await frame.getAttribute("aria-busy"), "false")
  assert.ok(await reveal.getByRole("img", { name: alt }).isVisible())
  assert.ok(await image.evaluate((node, previous) => node === previous, element))
  await page.waitForFunction(() => {
    const image = document.querySelector('.stage-demo [data-slot="mosaic-reveal-image"]')!
    return (
      getComputedStyle(image).opacity === "1" &&
      [...document.querySelectorAll('.stage-demo [data-slot="mosaic-reveal-tile"]')].every(
        (tile) => getComputedStyle(tile).opacity === "0",
      )
    )
  })
  assert.deepEqual(await geometry(), before, "Revealing the image must not move or resize its stage")

  await toggle.press("Space")
  await stage(page).locator('[data-slot="mosaic-reveal"][data-state="loading"]').waitFor()
  assert.equal(await image.getAttribute("aria-hidden"), "true")
  assert.equal(await image.getAttribute("src"), src)
  assert.ok(
    await image.evaluate((node, previous) => node === previous, element),
    "Replaying must retain the loaded image",
  )
  assert.deepEqual(await geometry(), before)
  await element.dispose()
}

async function checkVariantMobileFit(page: Page, selector: string, width: number) {
  await page.setViewportSize({ width, height: 844 })
  await page.waitForFunction(
    ({ selector, width }) => {
      const canvas = document.querySelector<HTMLElement>(`${selector} .fit-preview-content`)
      const frame = canvas?.parentElement
      const inset = frame?.classList.contains("fit-preview-frame") ? 8 : 0
      return (
        innerWidth === width &&
        frame &&
        canvas &&
        document.fonts.status === "loaded" &&
        canvas.offsetWidth === frame.clientWidth - inset
      )
    },
    { selector, width },
  )
  const fit = await page.locator(selector).evaluate(async (variant) => {
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    const canvas = variant.querySelector<HTMLElement>(".fit-preview-content")!
    const frame = canvas.parentElement!
    const bounds = frame.getBoundingClientRect()
    const child = canvas.firstElementChild!.getBoundingClientRect()
    return {
      fits:
        child.left >= bounds.left - 1 &&
        child.right <= bounds.right + 1 &&
        child.top >= bounds.top - 1 &&
        child.bottom <= bounds.bottom + 1,
      scale: new DOMMatrix(getComputedStyle(canvas).transform).a,
      overflow: document.documentElement.scrollWidth > innerWidth,
    }
  })
  assert.ok(fit.fits && fit.scale >= 0.8 && !fit.overflow, `${selector} must fit ${width}px: ${JSON.stringify(fit)}`)
}

async function checkCollaboratorAvatars(page: Page) {
  const variant = page.locator("#variant-collaborators")
  await variant.locator(".variant-preview-toggle").click()
  const group = variant.locator('[data-slot="collaborator-avatar-group"]')
  await group.waitFor()
  const summary = group.locator("[data-sd-collaborator-following]")
  const avery = group.getByRole("button", { name: "Follow Avery Park, Online", exact: true })
  const minh = group.getByRole("button", { name: "Follow Minh Tran, Away", exact: true })
  assert.equal(await avery.getAttribute("aria-pressed"), "true")
  assert.equal(await summary.innerText(), "Following Avery Park · Online")
  await minh.press("Space")
  assert.equal(await avery.getAttribute("aria-pressed"), "false")
  assert.equal(await minh.getAttribute("aria-pressed"), "true")
  assert.equal(await summary.innerText(), "Following Minh Tran · Away")
  await minh.press("Enter")
  assert.equal(await summary.innerText(), "Not following anyone")

  const overflow = group.getByRole("button", { name: "Show 2 more collaborators", exact: true })
  await overflow.press("Enter")
  const soren = page.getByRole("button", { name: "Follow Soren Kim, Online", exact: true })
  const isla = page.getByRole("button", { name: "Follow Isla Chen, Offline", exact: true })
  await soren.waitFor()
  assert.ok(await isla.isDisabled(), "An offline collaborator cannot be newly followed")
  await soren.press("Enter")
  await soren.waitFor({ state: "hidden" })
  assert.equal(await summary.innerText(), "Following Soren Kim · Online")
  assert.equal(await overflow.getAttribute("aria-expanded"), "false")
  await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Show 2 more collaborators")
  await overflow.press("Enter")
  await soren.waitFor()
  assert.equal(await soren.getAttribute("aria-pressed"), "true")
  await soren.press("Escape")
  await soren.waitFor({ state: "hidden" })

  const viewport = page.viewportSize()!
  for (const width of [390, 320]) {
    await checkVariantMobileFit(page, "#variant-collaborators", width)
    const geometry = await group.locator("[data-sd-collaborator-group] button").evaluateAll((nodes) =>
      nodes.map((node) => {
        const { x, y, width, height } = node.getBoundingClientRect()
        return { x, y, width, height }
      }),
    )
    assert.ok(geometry.every((box) => box.width >= 24 && box.height >= 24))
    for (let i = 0; i < geometry.length; i++)
      for (let j = i + 1; j < geometry.length; j++) {
        const a = geometry[i],
          b = geometry[j]
        assert.ok(
          a.x + a.width <= b.x + 0.5 ||
            b.x + b.width <= a.x + 0.5 ||
            a.y + a.height <= b.y + 0.5 ||
            b.y + b.height <= a.y + 0.5,
          "Collaborator targets must not overlap",
        )
      }
  }
  await page.setViewportSize(viewport)
  await variant.locator(".variant-preview-toggle").click()
}

async function checkParallelExecution(page: Page) {
  const variant = page.locator("#variant-parallel-agents")
  await variant.locator(".variant-preview-toggle").click()
  const timeline = variant.locator("[data-execution-lanes]")
  await timeline.waitFor()
  const spans = timeline.locator("[data-execution-span]")
  const names = await spans.evaluateAll((buttons) => buttons.map((button) => button.getAttribute("aria-label")))
  assert.equal(names.length, 9)
  assert.equal(new Set(names).size, names.length, "Every lane span needs a distinct accessible name")
  for (const name of names) assert.equal(await page.getByRole("button", { name: name!, exact: true }).count(), 1)
  assert.equal(await timeline.locator("[data-execution-lane]").count(), 3)
  for (const kind of ["fork", "wait", "join"])
    assert.equal(await timeline.locator(`[data-execution-span][data-kind="${kind}"]`).count(), 1)

  const research = timeline.getByRole("button", { name: "Read source files (Research agent)", exact: true })
  const detail = variant.locator("[data-block-inspector]")
  const coordinates = () =>
    spans.evaluateAll((buttons) =>
      buttons.map((button) => {
        const el = button as HTMLElement
        return [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]
      }),
    )
  const before = await coordinates()
  await research.press("Enter")
  assert.equal(await research.getAttribute("aria-pressed"), "true")
  assert.equal(await timeline.locator('[data-execution-span][aria-pressed="true"]').count(), 1)
  assert.equal(await detail.locator("h3").innerText(), "Read source files")
  assert.deepEqual(await coordinates(), before, "Selecting a span must not move its hit target")
  const waiting = timeline.getByRole("button", { name: "Wait for agents (Coordinator)", exact: true })
  await waiting.press("Space")
  assert.equal(await waiting.getAttribute("aria-pressed"), "true")
  assert.equal(await research.getAttribute("aria-pressed"), "false")
  assert.equal(await detail.locator("h3").innerText(), "Wait for agents")
  assert.equal(await detail.getByText("Wait", { exact: true }).count(), 1)
  assert.equal(await detail.getByText("1 s", { exact: true }).count(), 1)

  const viewport = page.viewportSize()!
  await checkVariantMobileFit(page, "#variant-parallel-agents", 390)
  assert.ok(
    await timeline.evaluate((el) => el.scrollWidth <= el.parentElement!.clientWidth + 1),
    "At 390px the shared axis fits",
  )
  await checkVariantMobileFit(page, "#variant-parallel-agents", 320)
  const last = timeline.getByRole("button", { name: "Assemble report (Coordinator)", exact: true })
  await last.press("Enter")
  assert.equal(await detail.locator("h3").innerText(), "Assemble report")
  const accessible = await timeline.evaluate((el) => {
    const scroller = el.parentElement!
    const left = scroller.getBoundingClientRect().left
    return (
      scroller.scrollLeft > 0 &&
      [...el.querySelectorAll("[data-execution-lane-heading]")].every(
        (heading) => Math.abs(heading.getBoundingClientRect().left - left) <= 1,
      ) &&
      [...el.querySelectorAll("[data-execution-span]")].every(
        (span) => span.getBoundingClientRect().width >= 24 && span.getBoundingClientRect().height >= 24,
      )
    )
  })
  assert.ok(accessible, "At 320px the timeline scrolls locally, keeping lane headings and hit targets readable")
  await page.setViewportSize(viewport)
  await variant.locator(".variant-preview-toggle").click()
}

async function checkContextCompaction(page: Page) {
  const variant = page.locator("#variant-compaction")
  await variant.locator(".variant-preview-toggle").click()
  const comparison = variant.locator('[data-slot="context-usage-meter"][data-comparison]')
  await comparison.waitFor()
  for (const [name, value] of [
    ["Before compaction", 112000],
    ["After compaction", 50000],
  ] as const) {
    const meter = comparison.getByRole("meter", { name, exact: true })
    assert.equal(await page.getByRole("meter", { name, exact: true }).count(), 1)
    assert.equal(await meter.getAttribute("aria-valuenow"), String(value))
    assert.equal(await meter.getAttribute("aria-valuemin"), "0")
    assert.equal(await meter.getAttribute("aria-valuemax"), "128000")
    const fraction = await meter.locator('[data-slot="meter-track"]').evaluate((el) => {
      const width = el.getBoundingClientRect().width
      const filled = [...el.querySelectorAll("[data-sd-context-segment]:not([hidden])")].reduce(
        (sum, segment) => sum + segment.getBoundingClientRect().width,
        0,
      )
      return filled / width
    })
    assert.ok(Math.abs(fraction - value / 128000) < 0.015, `${name}: the visible fill matches the reading`)
  }
  const table = comparison.getByRole("table", { name: "Context categories", exact: true })
  const categories = await table
    .locator("[data-sd-context-key]")
    .evaluateAll((rows) =>
      rows.map((row) => [
        row.querySelector("[data-sd-context-category]")?.textContent?.trim(),
        row.querySelector("[data-sd-context-count]")?.textContent?.trim(),
        row.querySelector("[data-sd-context-delta]")?.textContent?.trim(),
        row.querySelector("[data-sd-context-delta]")?.getAttribute("aria-label"),
      ]),
    )
  assert.deepEqual(categories, [
    ["System", "12K", "—", "No change"],
    ["Messages", "16K", "−46K", "46K fewer tokens"],
    ["Tool results", "14K", "−14K", "14K fewer tokens"],
    ["Summary", "8K", "+8K", "8K more tokens"],
    ["Attachments", "0", "−10K", "10K fewer tokens"],
  ])
  assert.ok(await comparison.getByText("62K tokens released", { exact: true }).isVisible())
  assert.ok(await comparison.getByText("78K tokens available", { exact: true }).isVisible())
  assert.equal(
    await comparison.locator('input, button, [role="slider"]').count(),
    0,
    "Compaction is a read-only measurement",
  )

  const viewport = page.viewportSize()!
  for (const width of [390, 320]) {
    await checkVariantMobileFit(page, "#variant-compaction", width)
    assert.ok(
      await comparison.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth + 1 &&
          [...el.querySelectorAll("[data-sd-context-key], [data-sd-context-heading]")].every(
            (row) => row.scrollWidth <= row.clientWidth + 1,
          ),
      ),
      `Context comparison values must remain within the preview at ${width}px`,
    )
  }
  await page.setViewportSize(viewport)
  await variant.locator(".variant-preview-toggle").click()
}

async function checkPreviews(items: typeof components) {
  if (!items.length) return
  const { page, errors } = await openPage()
  for (let item; (item = items.shift());) {
    if (usesClipboard(item.name)) await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
    await page.goto(`${base}${itemHref(item)}`, { waitUntil: "domcontentloaded" })
    const demoPart = stage(page).locator("[data-slot]").first()
    await demoPart.waitFor({ state: "attached" })
    assert.equal(await page.locator(".preview-example").count(), 0, "Do not duplicate the live playground")
    const demoNode = await demoPart.elementHandle()
    const { exposedChrome, hasVisibleDemo, live } = await page.evaluate(() => {
      const demo = document.querySelector(".stage-demo")!
      const snapshot = window.sodiumAgent!.snapshot()
      return {
        live: snapshot.filter((entry) => !entry.offPage).map(({ component, actions }) => ({ component, actions })),
        hasVisibleDemo: snapshot.some((entry) => !entry.offPage && !["more", "closed"].includes(entry.component)),
        exposedChrome: snapshot
          .filter((entry) => {
            if (entry.offPage || !entry.ref) return false
            const element = window.sodiumElementOf?.(entry.ref)
            return !!element && element !== demo && element.contains(demo)
          })
          .map((entry) => entry.component),
      }
    })
    assert.deepEqual(exposedChrome, [], `${item.name}: docs disclosure leaked into the demo's agent snapshot`)
    assert.equal(await page.locator(".agent-panel").count(), 0, `${item.name}: unexpected Agent inspector`)
    if (item.agent?.actions.length || item.agent?.reads.length)
      assert.ok(hasVisibleDemo, `${item.name}: no agent-visible demo`)
    const contract = agentContract(item)
    if (contract) {
      const expected = {
        ...contract.composition,
        ...contract.demo.controls,
        ...(contract.instance ? { [item.name]: contract.instance } : {}),
      }
      for (const [kind, actions] of Object.entries(expected)) {
        const targets = live.filter((entry) => entry.component === kind)
        assert.ok(targets.length, `${item.name}: missing ${kind} in the live bridge`)
        for (const action of actions)
          assert.ok(
            targets.some((entry) => entry.actions?.includes(action)),
            `${item.name}: missing ${kind}.${action}`,
          )
      }
    }
    for (const framework of ["solid", "react"] as const) {
      await choose(page, framework)
      assert.ok(
        await demoPart.evaluate((node, previous) => node === previous, demoNode),
        `${item.name}: playground remounted`,
      )
    }
    if (item.name === "brand-kit") {
      assert.equal(
        await stage(page).locator("[data-sd-brand-mark-art] svg").count(),
        4,
        "Playground must retain every mark",
      )
    }
    if (item.name === "button") {
      const button = stage(page).getByRole("button", { name: "Save changes" })
      const width = await button.evaluate(async (el) => {
        await document.fonts.ready
        return (el as HTMLElement).offsetWidth
      })
      await button.click()
      await button.locator('[data-show="pending"]').waitFor()
      assert.equal(
        await button.evaluate((el) => (el as HTMLElement).offsetWidth),
        width,
        "Pending must preserve the button width",
      )
      await button.locator('[data-show="idle"]').waitFor()
    }
    if (item.name === "stateful-button") {
      const button = stage(page).locator('[data-slot="stateful-button"]')
      await button.click()
      assert.equal(await button.getAttribute("data-state"), "loading")
      await stage(page).locator('[data-slot="stateful-button"][data-state="success"]').waitFor()
      await stage(page).getByRole("button", { name: "Idle", exact: true }).click()
    }
    if (item.name === "message" || item.name === "terminal") {
      const icons = stage(page).locator("[data-sd-copy-icon]")
      assert.ok(await icons.count(), "Copy icon must be present")
      for (const icon of await icons.all()) {
        assert.equal(await icon.evaluate((el) => getComputedStyle(el).opacity), "1", "Copy glyph must be visible")
      }
    }
    if (item.block) await checkBlockLayout(page, item.name)
    const steps = JSON.parse(await page.locator("#agent-steps").inputValue())
    assert.deepEqual(steps, contract?.demo.steps ?? [], `${item.name}: published demo steps differ`)
    if (steps.length) {
      const before = item.block ? await stage(page).innerText() : undefined
      const beforeState = item.block
        ? await page.evaluate(() =>
            JSON.stringify(
              window
                .sodiumAgent!.snapshot()
                .filter((e) => !e.offPage)
                .map(({ ref: _ref, ...entry }) => entry),
            ),
          )
        : undefined
      const beforeMarkup = item.category === "Motion" ? await stage(page).innerHTML() : undefined
      const result = await page.evaluate((steps) => window.sodiumAgent!.act({ steps }), steps)
      assert.ok(result.ok, `${item.name}: ${result.error?.message}`)
      if (item.block) {
        const afterState = await page.evaluate(() =>
          JSON.stringify(
            window
              .sodiumAgent!.snapshot()
              .filter((e) => !e.offPage)
              .map(({ ref: _ref, ...entry }) => entry),
          ),
        )
        assert.ok(
          (await stage(page).innerText()) !== before ||
            afterState !== beforeState ||
            (item.category === "Motion" && (await stage(page).innerHTML()) !== beforeMarkup),
          `${item.name}: agent steps should visibly change the demo`,
        )
        if (item.name === "voice-session") {
          const turns = stage(page).locator('[data-slot="voice-session-turn"]')
          await turns.filter({ hasText: "Move my cleaning to Friday" }).waitFor({ state: "attached" })
          await stage(page)
            .locator('[data-slot="voice-session-turn"][data-speaker="agent"]', { hasText: "Sure." })
            .waitFor({ state: "attached", timeout: 8000 })
          assert.equal(await stage(page).getByRole("button", { name: "End call" }).count(), 1)
        }
        await page.getByRole("button", { name: "Reset demo", exact: true }).click()
        await page.waitForFunction(
          (text) => document.querySelector<HTMLElement>(".stage-demo")?.innerText === text,
          before,
        )
      }
    }
    if (item.name === "copy-button") {
      await stage(page).locator('[data-slot="copy-button"][data-state="copied"]').waitFor()
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "pnpm install")
    }
    if (item.name === "fuse-undo-button") {
      assert.equal(await stage(page).locator('[data-slot="fuse-undo-button"]').getAttribute("data-state"), "committed")
      assert.ok(await stage(page).getByText("Workspace archived").isVisible())
    }
    if (item.name === "stateful-button") {
      assert.equal(await stage(page).locator('[data-slot="stateful-button"]').getAttribute("data-state"), "error")
    }
    if (item.name === "magnetic-action") {
      assert.ok(await stage(page).getByText("Saved", { exact: true }).isVisible())
    }
    if (item.name === "code-block") {
      await stage(page).locator('[data-slot="copy-button"][data-state="copied"]').waitFor()
      assert.match(
        await page.evaluate(() => navigator.clipboard.readText()),
        /^import \{ defineConfig \} from "vite"\n/,
      )
    }
    if (item.name === "color-picker") {
      assert.equal(await stage(page).getByRole("textbox", { name: "Label color value" }).inputValue(), "#16a34a")
      assert.equal(await stage(page).getByRole("option", { name: "green" }).getAttribute("aria-selected"), "true")
    }
    if (item.name === "json-viewer") {
      const tree = stage(page).getByRole("tree", { name: "Tool result" })
      assert.equal(await tree.getByRole("treeitem", { name: "0: 5 keys" }).getAttribute("aria-expanded"), "true")
      assert.equal(await tree.getByRole("treeitem", { name: "query: 3 keys" }).getAttribute("aria-expanded"), "false")
    }
    if (item.name === "rotation-dial") {
      assert.equal(
        await stage(page).getByRole("slider", { name: "Artwork rotation" }).getAttribute("aria-valuenow"),
        "270",
      )
    }
    if (item.name === "slide-to-confirm") {
      assert.equal(await stage(page).locator('[data-slot="slide-to-confirm"]').getAttribute("data-state"), "confirmed")
      assert.ok(await stage(page).getByText("Release published").isVisible())
    }
    if (item.name === "reorder-list") {
      assert.deepEqual(
        await stage(page)
          .locator('[data-slot="reorder-list-item"]')
          .evaluateAll((rows) => rows.map((row) => row.getAttribute("data-id"))),
        ["test", "review", "notes", "publish"],
      )
      assert.equal(await stage(page).getByRole("checkbox", { name: "Run tests" }).getAttribute("aria-checked"), "true")
    }
    if (item.name === "image-compare") {
      const compare = stage(page).locator("[data-sd-image-compare-stage]")
      const slider = compare.getByRole("slider", { name: "Comparison position" })
      const beforeCaption = compare.locator('[data-side="before"][data-hidden]')
      const afterCaption = compare.locator('[data-side="after"][data-hidden]')
      assert.equal(await compare.getAttribute("aria-label"), "Architectural study")
      await slider.press("End")
      assert.equal(await slider.inputValue(), "100")
      assert.equal(await slider.getAttribute("aria-valuetext"), "100% before, 0% after")
      assert.equal(await stage(page).getByRole("radio", { name: "Before" }).getAttribute("aria-checked"), "true")
      await afterCaption.waitFor({ state: "attached" })
      await slider.press("PageDown")
      assert.equal(await slider.inputValue(), "90")
      assert.equal(await stage(page).locator('[data-slot="segmented-control-item"][aria-checked="true"]').count(), 0)
      await slider.press("Home")
      assert.equal(await slider.inputValue(), "0")
      await beforeCaption.waitFor({ state: "attached" })
      await stage(page).getByRole("radio", { name: "Split" }).click()
      assert.equal(await slider.inputValue(), "50")
      const bounds = (await compare.boundingBox())!
      await compare.evaluate((el) => {
        el.setAttribute("data-test-clicks", "0")
        el.addEventListener("click", () => el.setAttribute("data-test-clicks", "1"))
      })
      await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
      await page.mouse.down()
      await page.mouse.move(bounds.x + bounds.width * 0.3, bounds.y + bounds.height / 2, { steps: 8 })
      await page.mouse.up()
      assert.ok(Math.abs(Number(await slider.inputValue()) - 30) <= 1)
      assert.equal(await compare.getAttribute("data-test-clicks"), "0", "A drag must not dispatch a click to the stage")
      await page.mouse.click(bounds.x + bounds.width * 0.7, bounds.y + bounds.height / 2)
      assert.ok(Math.abs(Number(await slider.inputValue()) - 70) <= 1)
      assert.equal(await compare.getAttribute("data-test-clicks"), "1")
      await page.getByRole("button", { name: "Reset demo", exact: true }).click()
      const variant = page.locator("#variant-vertical")
      await variant.locator(".variant-preview-toggle").click()
      const vertical = variant.locator("[data-sd-image-compare-stage]")
      const verticalSlider = vertical.getByRole("slider", { name: "Theme comparison position" })
      await verticalSlider.press("PageUp")
      assert.equal(await verticalSlider.inputValue(), "60")
      assert.equal(await verticalSlider.getAttribute("aria-valuetext"), "60% light, 40% dark")
      const alignment = await vertical.evaluate((el) => {
        const stage = el.getBoundingClientRect()
        const clip = el.querySelector("[data-sd-image-compare-clip]")!.getBoundingClientRect()
        const thumb = el.querySelector('[data-slot="slider-thumb"]')!.getBoundingClientRect()
        return { expected: stage.top + stage.height * 0.4, divider: clip.bottom, thumb: thumb.top + thumb.height / 2 }
      })
      assert.ok(Math.abs(alignment.expected - alignment.divider) < 1)
      assert.ok(Math.abs(alignment.divider - alignment.thumb) < 1)
      await variant.locator(".variant-preview-toggle").click()
    }
    if (item.name === "progress-ring") {
      assert.equal(
        await stage(page).getByRole("progressbar", { name: "Release progress" }).getAttribute("aria-valuenow"),
        "50",
      )
      assert.equal(
        await stage(page).getByRole("progressbar", { name: "Connecting" }).getAttribute("aria-valuenow"),
        null,
      )
    }
    if (item.name === "collapsible-stack") {
      assert.equal(await stage(page).locator('[data-slot="collapsible-stack-item"]').count(), 3)
      assert.ok(await stage(page).getByRole("button", { name: "Restore" }).isVisible())
    }
    if (item.name === "reaction-bar") {
      assert.equal(await stage(page).getByRole("button", { name: "Like" }).getAttribute("aria-pressed"), "true")
      assert.equal(await stage(page).getByRole("button", { name: "Star" }).getAttribute("aria-pressed"), "true")
    }
    if (item.name === "inline-confirm") {
      assert.ok(await stage(page).getByText("Token revoked").isVisible())
    }
    if (item.name === "hold-to-confirm") {
      const result = await page.evaluate(() =>
        window.sodiumAgent!.act({ steps: [{ ref: "Hold to archive", action: "press" }] }),
      )
      assert.equal(result.ok, false, "Agents must not bypass a physical confirmation")
      assert.match(result.error?.message ?? "", /Needs a person/)
      assert.equal(await stage(page).locator('[data-slot="hold-to-confirm"]').getAttribute("data-state"), "idle")
    }
    if (item.name === "animated-number") {
      const value = await page.evaluate(
        () => window.sodiumAgent!.snapshot().find((entry) => entry.label === "Processed tokens")?.value,
      )
      assert.equal(value, 1385)
    }
    if (item.name === "inline-editable-text") {
      assert.equal(await stage(page).getByRole("textbox", { name: "Project title" }).inputValue(), "Launch notes")
      assert.equal(await stage(page).locator("[data-sd-inline-announcement]").textContent(), "Saved: Launch notes")
    }
    if (item.name === "multi-select-tags") {
      assert.deepEqual(await stage(page).locator("[data-sd-tag]").allTextContents(), ["Design", "Frontend"])
    }
    if (item.name === "upload-progress-card") {
      assert.equal(
        await stage(page).locator('[data-slot="upload-progress-card"]').getAttribute("data-status"),
        "uploading",
      )
      assert.ok(await stage(page).getByRole("button", { name: "Cancel upload" }).isVisible())
    }
    if (item.name === "mosaic-reveal") await checkMosaicReveal(page)
    if (item.name === "feedback-roadmap") await checkFeedbackRoadmap(page)
    if (item.name === "prompt-library") await checkPromptLibrary(page)
    if (item.name === "avatar") await checkCollaboratorAvatars(page)
    if (item.name === "execution-inspector") await checkParallelExecution(page)
    if (item.name === "context-usage-meter") await checkContextCompaction(page)
    if (item.name === "progress" || item.name === "upload-progress-card") {
      const label = item.name === "progress" ? "value" : "progress"
      await page.getByRole("button", { name: "Customize", exact: true }).click()
      for (const value of [0, 25, 60, 100]) {
        await page.locator(`.inspector [aria-label="${label}"]`).click()
        await page.getByRole("option", { name: String(value), exact: true }).click()
        const bar = stage(page).getByRole("progressbar")
        assert.equal(await bar.getAttribute("aria-valuenow"), String(value))
        const fraction = await bar.evaluate((el) => {
          const track = el.querySelector('[data-slot="progress-track"]')!.getBoundingClientRect()
          const indicator = el.querySelector('[data-slot="progress-indicator"]')!.getBoundingClientRect()
          return indicator.width / track.width
        })
        assert.ok(Math.abs(fraction - value / 100) < 0.005, `${item.name}: fill must match its value`)
      }
    }
    await demoNode.dispose()
    assert.deepEqual(errors, [])
    console.log(`✓ ${item.name}: one live demo, both code frameworks, agent steps`)
  }

  await page.close()
}

async function checkInput(page: Page) {
  await page.goto(`${base}/components/input`)
  const input = stage(page).locator('[data-slot="input"]')
  await input.fill("Retained value")
  await page.getByRole("button", { name: "Customize", exact: true }).click()
  await page.locator(".inspector").getByRole("textbox", { name: "placeholder" }).fill("Custom placeholder")
  const ref = await page.evaluate(
    () => window.sodiumAgent!.snapshot().find((entry) => entry.label === "Project name")?.ref,
  )
  await choose(page, "solid")
  assert.equal(await input.inputValue(), "Retained value")
  assert.equal(await input.getAttribute("placeholder"), "Custom placeholder")
  await page.locator(".playground-code").getByRole("button", { name: "Code", exact: true }).click()
  await page.getByRole("button", { name: "Complete", exact: true }).click()
  assert.ok((await page.locator(".viewer-source .code-body").innerText()).includes("createSignal"))
  await choose(page, "react")
  assert.ok((await page.locator(".viewer-source .code-body").innerText()).includes("useState"))
  assert.equal(
    await page.evaluate(() => window.sodiumAgent!.snapshot().find((entry) => entry.label === "Project name")?.ref),
    ref,
  )

  assert.ok(ref, "Project name must have an agent ref")
  const inputNode = await input.elementHandle()
  let expected = "Retained value"
  for (const fw of ["solid", "react"] as const) {
    await choose(page, fw)
    assert.ok(await input.evaluate((node, previous) => node === previous, inputNode))
    assert.equal(await input.inputValue(), expected)
    expected = `Updated in ${fw}`
    const result: Awaited<ReturnType<NonNullable<Window["sodiumAgent"]>["act"]>> = await page.evaluate(
      ({ ref, value }) =>
        window.sodiumAgent!.act({
          steps: [{ ref, action: "setValue", args: [value] }],
        }),
      { ref, value: expected },
    )
    assert.ok(result.ok, result.error?.message)
    assert.equal(await input.inputValue(), expected)
  }
  await inputNode.dispose()

  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  for (const fw of ["solid", "react"] as const) {
    await choose(page, fw)
    await page.getByRole("button", { name: "Copy prompt", exact: true }).click()
    assert.ok((await page.evaluate(() => navigator.clipboard.readText())).includes(`/r/${fw}/input.json`))
    await page.getByRole("button", { name: "Copy prompt", exact: true }).waitFor()
  }
}

async function checkDemoDependencies(page: Page) {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto(base + "/components/dialog#example")
  await page.locator(".viewer-source .code-body").waitFor()
  const copy = page.getByRole("button", { name: "Copy prompt", exact: true })
  await copy.click()
  const prompt = await page.evaluate(() => navigator.clipboard.readText())
  assert.match(prompt, /Complete example/)
  assert.match(prompt, /\/input\.json/)
  await page.goto(base + "/components/input#variant-with-button")
  const variant = page.locator("#variant-with-button")
  await variant.locator(".variant-code-toggle").click()
  await variant.getByRole("button", { name: /install prompt/ }).click()
  const variantPrompt = await page.evaluate(() => navigator.clipboard.readText())
  assert.match(variantPrompt, /\/button\.json/)
  assert.match(variantPrompt, /\/input\.json/)
}

async function checkSelect(page: Page) {
  await page.goto(`${base}/components/select`)
  const previewNode = await stage(page).locator('[data-slot="select-trigger"]').elementHandle()
  assert.ok(previewNode)
  const codeToggle = page.locator(".playground-code").getByRole("button", { name: "Code", exact: true })
  const code = page.locator(".playground-snippet")
  assert.equal(await codeToggle.getAttribute("aria-expanded"), "false")
  assert.equal(await code.isVisible(), false)
  await choose(page, "solid")
  assert.equal(await code.isVisible(), false, "Changing framework must not expand the code")
  await codeToggle.click()
  await code.waitFor({ state: "visible" })
  assert.ok((await code.innerText()).includes("<For each={regions}>"))
  await choose(page, "react")
  assert.ok((await code.innerText()).includes("regions.map("))
  assert.equal(await codeToggle.getAttribute("aria-expanded"), "true")
  await codeToggle.click()
  await code.waitFor({ state: "hidden" })
  assert.ok(await page.getByRole("button", { name: "Copy code", exact: true }).isVisible())
  assert.ok(await page.getByRole("button", { name: "Copy prompt", exact: true }).isVisible())
  assert.ok(await stage(page).isVisible())
  assert.ok(
    await stage(page)
      .locator('[data-slot="select-trigger"]')
      .evaluate((node, previous) => node === previous, previewNode),
  )
  await previewNode.dispose()
  const variant = page.locator(".variant").first()
  const variantToggle = variant.locator(".variant-preview-toggle")
  assert.equal(await variantToggle.getAttribute("aria-expanded"), "false")
  await variantToggle.click()
  const variantPart = variant.locator(".preview-variant [data-slot]").first()
  await variantPart.waitFor({ state: "visible" })
  const variantNode = await variantPart.elementHandle()
  await choose(page, "solid")
  assert.ok(await variantPart.evaluate((node, previous) => node === previous, variantNode))
  await variantNode?.dispose()
}

async function checkPreviewTheme(page: Page, selector: string) {
  const mismatches = await page
    .locator(selector)
    .first()
    .evaluate((preview) => {
      const base = getComputedStyle(document.documentElement)
      const demo = getComputedStyle(preview)
      return ["--sd-bg", "--sd-fg", "--sd-surface", "--sd-muted", "--sd-border", "--sd-primary", "--sd-font"].filter(
        (token) => demo.getPropertyValue(token) !== base.getPropertyValue(token),
      )
    })
  assert.deepEqual(mismatches, [], `Site styling leaked into ${selector}`)
}

async function checkThemeToggle(page: Page) {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  const reveal = await page.getByRole("button", { name: "Use dark theme" }).evaluate(async (button) => {
    if (!(button instanceof HTMLButtonElement)) throw new Error("Expected a theme button")
    button.click()
    const transition = document.activeViewTransition!
    await transition.ready
    const { x, y, width, height } = button.getBoundingClientRect()
    const mask = getComputedStyle(document.documentElement, "::view-transition-old(root)").maskImage
    const clickable = button.contains(document.elementFromPoint(x + width / 2, y + height / 2))
    await transition.finished
    return { mask, clickable }
  })
  assert.match(reveal.mask, /radial-gradient\(circle/)
  assert.ok(reveal.clickable, "The theme reveal blocked a second click")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.getByRole("button", { name: "Use light theme" }).press("Enter")
  assert.equal(await page.evaluate(() => !!document.activeViewTransition), false)
  assert.equal(await page.evaluate(() => localStorage.getItem("sodium-theme")), "light")
}

async function checkCatalogs(page: Page) {
  await page.goto(base + "/blocks/portfolio")
  const suggestion = page.locator('.not-found a[href="/templates/portfolio"]')
  await suggestion.waitFor()
  assert.equal(await stage(page).count(), 0)
  await suggestion.click()
  await stage(page).waitFor()
  assert.equal(new URL(page.url()).pathname, "/templates/portfolio")
  const blocks = freeBlocks.filter((item) => item.layer !== "template")
  await page.goto(`${base}/?intro=0`)
  const galleryPart = page.locator(".home-showcase .workbench-preview [data-slot]").first()
  await galleryPart.waitFor({ state: "attached" })
  await checkThemeToggle(page)
  await checkPreviewTheme(page, ".workbench-preview")
  const galleryNode = await galleryPart.elementHandle()
  await page.getByRole("button", { name: "Search Sodium" }).click()
  await page.getByRole("option", { name: /Show code in Solid/ }).click()
  assert.equal(await page.evaluate(() => localStorage.getItem("sodium:framework")), "solid")
  assert.ok(await galleryPart.evaluate((node, previous) => node === previous, galleryNode))
  await galleryNode.dispose()

  await page.goto(`${base}/blocks`)
  const exhibits = page.locator(".block-showcase-item")
  const firstExhibitPreview = exhibits.first().locator(".exhibit-demo [data-slot]:visible").first()
  await exhibits.first().scrollIntoViewIfNeeded()
  await firstExhibitPreview.waitFor()
  await checkPreviewTheme(page, ".exhibit-demo")
  assert.equal(await exhibits.count(), blocks.length)
  await page.getByRole("button", { name: "List", exact: true }).click()
  await page.locator(".block-index-card").first().waitFor()
  assert.equal(await page.locator(".block-index-card").count(), blocks.length)
  await page.getByRole("searchbox", { name: "Filter blocks" }).fill("research workbench")
  assert.equal(await page.locator(".block-index-card").count(), 1)
  assert.equal(Number(await page.locator(".showcase-total").textContent()), 1)
  assert.equal(await page.locator(".block-index-card").getAttribute("href"), "/blocks/research-workbench")
  await page.getByRole("searchbox", { name: "Filter blocks" }).fill("")
  await page.getByRole("button", { name: "Demos", exact: true }).click()
  await firstExhibitPreview.waitFor()
  assert.equal(await exhibits.count(), blocks.length)
  for (const group of new Set(blocks.map((item) => item.block!.group))) {
    const filter = page.getByRole("button", { name: group, exact: true })
    await filter.click()
    await page.waitForFunction(
      (group) =>
        document.querySelector(".blocks-category-filters [aria-pressed='true']")?.textContent?.trim() === group,
      group,
    )
    assert.equal(
      await page.locator(".block-showcase-item").count(),
      blocks.filter((item) => item.block!.group === group).length,
    )
  }
  await page.setViewportSize({ width: 320, height: 720 })
  await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth)

  await page.goto(`${base}/primitives`)
  await page.locator(".primitive").first().waitFor()
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "Primitives overflow at 320px",
  )

  const primitiveCount = components.filter((item) => !item.block).length
  const buttonCard = page.locator('.cat-card[data-card="button"]')
  const liveButton = buttonCard.locator('[data-slot="button"]').first()
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 720 })
    await page.goto(`${base}/components`)
    await buttonCard.scrollIntoViewIfNeeded()
    await liveButton.waitFor()
    await checkPreviewTheme(page, ".cat-card-stage")
    assert.equal(await page.locator(".cat-card").count(), primitiveCount)
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `Live catalog overflows at ${width}px`,
    )
  }
  await page.getByRole("button", { name: "List", exact: true }).click()
  await page.locator(".catalog-index-row").first().waitFor()
  assert.equal(await page.locator(".catalog-index-row").count(), primitiveCount)
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "Index catalog overflows at 320px",
  )
  await page
    .getByRole("group", { name: "Filter by family" })
    .getByRole("button", { name: "Actions & confirmation", exact: true })
    .click()
  assert.equal(
    Number(await page.locator(".showcase-total").textContent()),
    await page.locator(".catalog-index-row").count(),
  )
  assert.ok(await page.locator('[data-index-component="button"]').isVisible())
  assert.equal(await page.locator('[data-index-component="input"]').count(), 0)
  await page.getByRole("button", { name: "Demos", exact: true }).click()
  await liveButton.waitFor()
  assert.equal(await page.locator('[data-card="input"]').count(), 0)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))

  await page.setViewportSize({ width: 1280, height: 844 })
  await page.goto(`${base}/components?group=Buttons+%26+actions&q=actions+and+confirmation&view=index`)
  await page.locator(".catalog-index-row").first().waitFor()
  assert.equal(await page.locator(".catalog-index-row").count(), 14)
  const dock = page.locator('.site-dock[data-slot="floating-dock"][data-mode="navigation"]')
  const dockItems = dock.locator("[data-sd-dock-item]:visible")
  assert.equal(await dockItems.count(), 6)
  const dockGeometry = () =>
    dockItems.evaluateAll((items) =>
      items.map((item) => {
        const rect = item.getBoundingClientRect()
        const label = item.querySelector("[data-sd-dock-label]")!
        return { box: [rect.x, rect.y, rect.width, rect.height], label: label.getBoundingClientRect().toJSON() }
      }),
    )
  const fixedDock = await dock.boundingBox()
  const fixedItems = await dockGeometry()
  assert.ok(fixedItems.every((item) => item.label.width > 0 && item.label.height > 0))
  assert.equal(await dock.locator('[aria-current="page"]').getAttribute("aria-label"), "Components")
  await dock.getByRole("link", { name: "Blocks", exact: true }).hover()
  assert.deepEqual(await dock.boundingBox(), fixedDock)
  assert.deepEqual(await dockGeometry(), fixedItems)
  await dock.getByRole("link", { name: "Components", exact: true }).click()
  await liveButton.waitFor()
  assert.equal(new URL(page.url()).search, "")
  assert.equal(await page.locator(".cat-card").count(), primitiveCount)
  assert.equal(Number(await page.locator(".showcase-total").textContent()), primitiveCount)
  await page.setViewportSize({ width: 1280, height: 820 })
  await page.evaluate(() => document.fonts.ready)
  const label = await page.locator(".cat-card-meta").nth(1).boundingBox()
  const dockBox = await dock.boundingBox()
  assert.ok(label && dockBox && label.y + label.height / 2 < dockBox.y, "Dock covers the first row of catalog labels")

  await page.setViewportSize({ width: 980, height: 820 })
  const filter = page.getByRole("button", { name: "Form fields & editing", exact: true })
  const position = await filter.boundingBox()
  await filter.click()
  assert.deepEqual(await filter.boundingBox(), position, "Changing the result count moved the filter under the pointer")

  await page.goto(`${base}/templates`)
  await checkPreviewTheme(page, ".template-stage")
  await page.goto(`${base}/components/button`)
  await checkPreviewTheme(page, ".stage-demo")
}

async function checkHoverCard(page: Page) {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto(`${base}/components/hover-card#variant-time-zones`)
  const timeTrigger = page.getByRole("button", { name: "Review at 18:00 UTC" })
  await timeTrigger.scrollIntoViewIfNeeded()
  const restingWidth = (await timeTrigger.boundingBox())!.width
  await timeTrigger.hover()
  await page.getByText("Tue 19 Jan, 03:00").waitFor()
  await timeTrigger.evaluate(
    () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  )
  assert.equal((await timeTrigger.boundingBox())!.width, restingWidth)
}

async function checkGitHub(page: Page) {
  const repo = "https://github.com/hluaguo/sodium"
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(base)
  const header = page.getByRole("banner").getByRole("link", { name: "Star on GitHub 1,234 stars" })
  assert.equal(await header.getAttribute("href"), repo)
  for (const section of [".home-hero", ".home-finale", ".footer"]) {
    const link = page.locator(section).getByRole("link", { name: /GitHub/ })
    assert.equal(await link.getAttribute("href"), repo)
    assert.equal(await link.getAttribute("target"), "_blank")
  }
  assert.equal(
    await page.locator(".home-hero").getByRole("link", { name: "Explore components" }).getAttribute("href"),
    "/components",
  )
  await page.goto(base + "/components/button")
  const source = page.getByRole("link", { name: "View source on GitHub" })
  for (const framework of ["react", "solid"] as const) {
    await choose(page, framework)
    assert.equal(await source.getAttribute("href"), `${repo}/blob/main/sodium/registry/${framework}/ui/button.tsx`)
  }
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  const copy = page.getByRole("button", { name: "Copy code", exact: true })
  const invite = page.getByRole("button", { name: "Star on GitHub" })
  await copy.click()
  await invite.waitFor()
  assert.ok((await page.evaluate(() => navigator.clipboard.readText())).includes("Button"))
  await page.locator('.site-toaster [data-slot="toast"]:not([data-starting-style])').waitFor()
  const dock = await page.locator(".site-dock").boundingBox()
  const action = await invite.boundingBox()
  assert.ok(dock && action && action.y + action.height <= dock.y, "The star invitation covers the navigation")
  await page.reload()
  await copy.click()
  await copy.waitFor()
  assert.equal(await invite.count(), 0, "A second copy must not ask for another star")
  console.log("✓ GitHub links, framework source and one-time invitation after copying code")
}

async function checkSharedPages(clipboardItems: typeof components) {
  await checkPreviews(clipboardItems)
  const { page, errors } = await openPage()
  if (includes("input")) {
    await checkInput(page)
    await checkDemoDependencies(page)
  }
  if (includes("select")) await checkSelect(page)
  if (shared) {
    await checkCatalogs(page)
    await checkFoundations(page, base)
    await checkGitHub(page)
  }
  if (includes("hover-card")) await checkHoverCard(page)
  assert.deepEqual(errors, [])
  await page.close()
}

try {
  const items = components.filter((item) => includes(item.name))
  const previews = items.filter((item) => !usesClipboard(item.name))
  const workerCount = Math.min(5, Math.max(1, Math.floor(availableParallelism() / 2)), previews.length + 1)
  await Promise.all(
    Array.from({ length: workerCount }, async (_, index) => {
      if (index === 0) await checkSharedPages(items.filter((item) => usesClipboard(item.name)))
      await checkPreviews(previews)
    }),
  )
  console.log(`Passed ${items.length} live preview checks.`)
} finally {
  await browser.close()
  await new Promise<void>((resolve) => server.httpServer.close(() => resolve()))
}
