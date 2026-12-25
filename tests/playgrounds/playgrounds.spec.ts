import { checkFoundations } from "./foundations.ts"
import { checkEventLanding, checkProductLanding, checkSaasLanding } from "./landing-pages.ts"
import { agentContract } from "../../sodium/registry/agents.ts"
import assert from "node:assert/strict"
import { expect, test, type Locator, type Page } from "@playwright/test"
import {
  itemHref,
  uiItems,
  components,
  blocks,
  groupOf,
  FRAMEWORK_INFO,
  type Framework,
} from "../../sodium/registry/registry.ts"

import { blockLayouts, frameworkExamples, kineticTypography, screenshotPath } from "./layouts.ts"
import { siteUrl } from "../site.ts"

const screenshots = process.env.SODIUM_SCREENSHOTS === "1"

const stage = (page: Page) => page.locator(".stage-demo")

function readStageText() {
  const root = document.querySelector<HTMLElement>(".stage-demo")
  if (!root) return ""
  const clocks = '[data-sd-local-time-value], [data-slot="world-clock"] time'
  if (!root.querySelector(clocks)) return root.innerText
  const parts: string[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement
    if (!parent || parent.closest(clocks)) continue
    if (!parent.checkVisibility({ visibilityProperty: true })) continue
    const value = node.nodeValue?.trim()
    if (value) parts.push(value)
  }
  return parts.join("\n")
}

const studioViewport = { width: 1920, height: 1080 }

async function checkBlockLayout(page: Page, item: (typeof components)[number]) {
  const { name } = item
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
    if (screenshots)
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
  const enabled = stage(page).locator(
    'button:visible:not([disabled]):not([aria-disabled="true"]):not([inert]):not([inert] *)',
  )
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

const usesClipboard = (name: string) => ["copy-button", "code-block", "git-history", "design-preview"].includes(name)

async function checkDesignPreview(page: Page) {
  const preview = stage(page).locator('[data-slot="design-preview"]')
  const canvas = preview.getByRole("group", { name: "Page preview" })
  const inspector = preview.getByRole("complementary", { name: "Element inspector" })
  const mode = preview.getByRole("button", { name: "Design mode" })
  const subscribe = canvas.getByRole("button", { name: "Pin Start subscription" })
  const title = canvas.getByRole("button", { name: "Pin Checkout" })
  const note = inspector.getByRole("textbox", { name: "Fix note" })
  await expect(mode).toHaveAttribute("aria-pressed", "true")
  await expect(subscribe).toHaveAttribute("aria-pressed", "true")
  await expect(inspector).toContainText("Increase the touch target from 40 to 44px.")
  await expect(inspector.locator("dd")).toHaveText(["500 14px Geist", "0 16px", "12px", "16.8:1"])
  await title.hover()
  await expect(title.locator("[data-sd-preview-bounds]")).toHaveCSS("opacity", "1")
  await expect(subscribe).toHaveAttribute("aria-pressed", "true")
  await title.click()
  await expect(inspector.locator("code")).toHaveText("#checkout h1")
  await expect(inspector.locator("[data-sd-preview-issue]")).toHaveCount(0)
  await note.fill("Align the heading.")
  await mode.click()
  await expect(mode).toHaveAttribute("aria-pressed", "false")
  await expect(inspector).toHaveCount(0)
  await expect(canvas.getByRole("button", { name: "Checkout", exact: true })).toBeDisabled()
  await mode.press("Space")
  await expect(note).toHaveValue("Align the heading.")
  await subscribe.press("Enter")
  await expect(note).toHaveValue("")
  const desktop = await canvas.evaluate((node) => node.clientWidth)
  await preview.getByRole("radio", { name: "Desktop" }).press("ArrowRight")
  await expect(preview).toHaveAttribute("data-viewport", "mobile")
  assert.ok((await canvas.evaluate((node) => node.clientWidth)) < desktop)
  const width = await subscribe.evaluate((node) => (node as HTMLElement).offsetWidth)
  await expect(inspector).toContainText(`${width} × 40 px`)
  const hostTheme = await page.locator("html").getAttribute("data-theme")
  const theme = (await canvas.getAttribute("data-theme")) === "light" ? "dark" : "light"
  await preview.getByRole("radio", { name: theme === "dark" ? "Dark" : "Light" }).click()
  await expect(canvas).toHaveAttribute("data-theme", theme)
  assert.equal(await page.locator("html").getAttribute("data-theme"), hostTheme)
  const fix = "Tighten padding to 16px on mobile."
  await note.fill(fix)
  const copy = inspector.getByRole("button", { name: "Copy context" })
  await copy.click()
  await expect(copy).toHaveAttribute("data-state", "copied")
  const context = await page.evaluate(() => navigator.clipboard.readText())
  assert.ok(context.includes("http://localhost:5173/checkout"))
  assert.ok(context.includes(`(mobile, ${theme})`))
  assert.ok(context.includes('#checkout button[type="submit"]'))
  assert.ok(context.includes(`${width} × 40 px`))
  assert.ok(context.endsWith(fix))
  await inspector.getByRole("button", { name: "Send to agent" }).click()
  await expect(inspector.getByRole("button", { name: "Sent to agent" })).toBeVisible()
  await expect(stage(page).locator("output")).toHaveText(`Sent button · mobile · ${theme} — ${fix}`)
  await note.clear()
  await expect(stage(page).locator("output")).toHaveCount(0)
  await expect(inspector.getByRole("button", { name: "Send to agent" })).toBeVisible()
  await inspector.getByRole("button", { name: "Clear pin" }).click()
  await expect(subscribe).toBeFocused()
  await expect(inspector).toContainText("Select an element")
  await expect(copy).toHaveCount(0)
}

async function checkGitHistory(page: Page) {
  const history = stage(page).getByRole("region", { name: "Git history" })
  const rows = history.getByRole("option")
  const selected = history.getByRole("option", { selected: true })
  const search = history.getByRole("searchbox", { name: "Search commits" })
  await expect(rows).toHaveCount(9)
  await expect(selected).toContainText("a011782")
  await history.getByRole("button", { name: "search.test.ts" }).click()
  const patch = history.getByRole("group", { name: "Changes in search.test.ts" })
  await expect(patch).toContainText("restores the previous query")
  await expect(patch.locator('[data-type="add"]')).toHaveCount(8)
  await selected.press("End")
  await expect(rows.last()).toBeFocused()
  await expect(selected).toContainText("646d625")
  await selected.press("ArrowUp")
  await expect(selected).toContainText("v0.4.0")
  await selected.press("Home")
  await expect(rows.first()).toBeFocused()
  await selected.press("ArrowDown")
  await expect(selected).toContainText("29d0cfc")
  await expect(history.getByRole("button", { name: /Inspect parent/ })).toHaveCount(2)
  await history.getByRole("radio", { name: "Worktrees" }).click()
  await expect(rows).toHaveCount(2)
  await expect(selected).toContainText("wt/agent-studio")
  await history.getByRole("radio", { name: "Feature" }).click()
  await expect(rows).toHaveCount(2)
  await search.fill("no matching revision")
  await expect(rows).toHaveCount(0)
  await history.getByRole("button", { name: "Reset filters" }).click()
  await expect(rows).toHaveCount(9)
  await expect(selected).toBeFocused()
  await expect(search).toHaveValue("")
  await search.fill("feat/theme-studio")
  await expect(rows).toHaveCount(1)
  await history.getByRole("button", { name: "Inspect parent 81161b2" }).click()
  await expect(selected).toContainText("81161b2")
  await expect(selected).toBeFocused()
  await expect(search).toHaveValue("")
  await history.getByRole("button", { name: "Copy commit SHA" }).click()
  await history.locator('[data-slot="copy-button"][data-state="copied"]').waitFor()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "81161b2199d2dec3b7a0ff78830f8cb1a38dab09")
}

async function checkFleetBoard(page: Page) {
  const board = stage(page).getByRole("region", { name: "Agent tasks" })
  const summary = board.locator('[data-slot="fleet-board-summary"] dd')
  const search = board.getByRole("searchbox", { name: "Search tasks" })
  const cards = board.locator('[data-slot="fleet-board-card"]')
  const button = (name: string) => board.getByRole("button", { name, exact: true })
  const lane = (column: string) => board.locator(`[data-slot="fleet-board-lane"][data-column="${column}"]`)
  await expect(summary).toHaveText(["2", "2", "1", "2", "88.9k"])
  await expect(cards).toHaveCount(7)
  const lanes = board.locator('[data-slot="fleet-board-lane"]')
  await expect(lanes).toHaveCount(4)
  assert.ok(
    await lanes.evaluateAll((nodes) =>
      nodes.every((node, index) => {
        const rect = node.getBoundingClientRect()
        const first = nodes[0].getBoundingClientRect()
        return (
          rect.top === first.top &&
          Math.abs(rect.width - first.width) < 1 &&
          (!index || rect.left >= nodes[index - 1].getBoundingClientRect().right)
        )
      }),
    ),
  )
  await search.fill("REMOTE/vps")
  await expect(cards).toHaveAttribute("data-id", "build")
  await board.getByRole("radio", { name: "Local" }).click()
  await expect(board.getByText("No matching tasks.")).toBeVisible()
  await button("Reset filters").press("Enter")
  await expect(search).toBeFocused()
  await expect(search).toHaveValue("")
  await expect(cards).toHaveCount(7)
  await board.getByRole("radio", { name: "All", exact: true }).press("ArrowRight")
  await expect(cards).toHaveCount(4)
  await search.fill(" OPUS  .worktrees ")
  await expect(cards).toHaveAttribute("data-id", "history")
  const open = button("Open thread for Index Git history")
  await open.press("Space")
  await expect(open).toHaveAttribute("aria-expanded", "true")
  await expect(cards.locator('[data-slot="fleet-board-thread"] code')).toHaveText("studio/.worktrees/git-history")
  const approve = button("Approve Index Git history")
  await expect(approve).toHaveAttribute("data-agent-confirm", "Apply the index migration?")
  await expect(button('Move "Index Git history" to Done')).toHaveAttribute(
    "data-agent-confirm",
    "Apply the index migration?",
  )
  await approve.press("Enter")
  await expect(lane("done")).toContainText("Index Git history")
  await expect(button("Reopen Index Git history")).toBeFocused()
  await expect(summary).toHaveText(["2", "2", "0", "3", "88.9k"])
  await expect(board.getByText("Apply the index migration?")).toHaveCount(0)
  await button("Reopen Index Git history").press("Space")
  await expect(lane("queued")).toContainText("Index Git history")
  await button('Move "Index Git history" to Running').press("Enter")
  await expect(button("Review Index Git history")).toBeFocused()
  await button("Review Index Git history").click()
  await expect(lane("review")).toContainText("Index Git history")
  await button('Move "Index Git history" to Running').press("Enter")
  await lane("running").getByText("Index Git history").dragTo(lane("done"))
  await expect(lane("done")).toContainText("Index Git history")
  await expect(board.locator("[data-drop]")).toHaveCount(0)
  await button("New task").press("Enter")
  const title = board.getByRole("textbox", { name: "Task title" })
  await expect(title).toBeFocused()
  await title.fill("   ")
  await expect(button("Create task")).toBeDisabled()
  await title.press("Escape")
  await expect(button("New task")).toBeFocused()
  await button("New task").click()
  await title.fill("  Retry failed checks  ")
  await title.press("Enter")
  await expect(lane("queued").getByText("Retry failed checks", { exact: true })).toBeVisible()
  await expect(search).toHaveValue("")
  await expect(board.getByRole("radio", { name: "All", exact: true })).toBeChecked()
  await expect(cards).toHaveCount(8)
  await button("Start Retry failed checks").click()
  await expect(lane("running")).toContainText("Retry failed checks")
  assert.ok(await cards.evaluateAll((rows) => rows.every((row) => !row.getAnimations().length)))
}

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

async function checkAgentStudio(page: Page) {
  const studio = stage(page).locator('[data-slot="agent-studio"]')
  const button = (name: string) => studio.getByRole("button", { name, exact: true })
  const radio = (name: string) => studio.getByRole("radio", { name, exact: true })
  const toggle = (name: string) => studio.getByRole("switch", { name, exact: true })
  const picker = (name: string) => studio.getByRole("combobox", { name, exact: true })
  const pick = async (name: string, choice: string) => {
    await picker(name).click()
    await page.getByRole("option", { name: choice, exact: true }).click()
  }
  const prompt = studio.getByRole("textbox", { name: "Prompt" })
  const diff = button("Toggle workbench")
  const tab = (name: string) => studio.getByRole("tab", { name, exact: true })
  const totals = (target: ReturnType<typeof button>) =>
    target.locator("[data-sd-agent-totals] [data-sd-number-readable]")

  const sidebar = button("Toggle sidebar")
  const review = studio.getByRole("complementary", { name: "Workbench" })
  const tokens = async () => Number(await studio.getByRole("meter", { name: "Context" }).getAttribute("aria-valuenow"))
  const before = await tokens()
  const box = studio.locator("[data-sd-composer-box]")
  const rail = studio.locator("[data-sd-agent-composer-rail]")
  await expect(studio.locator('[data-slot="agent-studio-header"] [data-slot="context-usage-meter"]')).toHaveCount(0)
  await expect(rail.getByRole("meter", { name: "Context" })).toBeVisible()
  const track = await rail.locator('[data-slot="meter-track"]').boundingBox()
  assert.ok(track && track.height <= 4 && track.width < 100, "Keep the context meter compact in the utility rail")
  await expect(review.getByRole("tab")).toHaveText(["Diff", "Preview", "Git", "Trace"])
  const tools = await box.getByRole("combobox").evaluateAll((triggers) =>
    triggers.map((trigger) => {
      const { y, height } = trigger.getBoundingClientRect()
      return { name: trigger.ariaLabel, y, height }
    }),
  )
  assert.deepEqual(
    tools.map((tool) => tool.name),
    ["Model", "Effort", "Mode"],
  )
  assert.ok(
    tools.every((tool) => tool.y === tools[0].y && tool.height === tools[0].height),
    "Align the composer pickers",
  )
  await expect(rail.getByRole("combobox")).toHaveText(["Worktree", "Approval"])
  await expect(rail.locator("[data-sd-agent-branch]")).toHaveText("fix/search-spacing")
  await expect(picker("Effort")).toHaveText("Medium")
  await pick("Effort", "Low")
  await expect(picker("Effort")).toHaveText("Low")
  await pick("Effort", "Medium")
  await expect(sidebar).toHaveAttribute("aria-pressed", "true")
  await expect(diff).toHaveAttribute("aria-pressed", "true")
  await expect(totals(diff)).toHaveText(["+6", "−1"])
  const divider = studio.getByRole("separator", { name: "Resize workbench" })
  const width = async () => (await review.boundingBox())!.width
  const initial = await width()
  await divider.press("ArrowLeft")
  await expect.poll(width).toBeGreaterThan(initial)
  await divider.press("ArrowRight")
  await divider.hover()
  const handle = (await divider.boundingBox())!
  await page.mouse.down()
  await page.mouse.move(handle.x - 36, handle.y + handle.height / 2, { steps: 4 })
  await page.mouse.up()
  await expect.poll(width).toBeGreaterThan(initial + 20)
  await button("Subagent: Normalize input").press("Enter")
  await expect(studio.getByText(/Mapped the index/)).toBeVisible()
  await button("Subagent: Normalize input").press("Space")
  await tab("Trace").click()
  await expect(studio.locator("[data-execution-lane]")).toHaveCount(3)
  await tab("Preview").click()
  await radio("Mobile").click()
  await button("Pin Start subscription").click()
  await button("Send to agent").click()
  const pin = button("Remove attachment: Pin · button · mobile")
  await expect(pin).toBeAttached()
  await tab("Git").click()
  await expect(studio.locator("[data-sd-git-repo]")).toContainText("fix/search-spacing")
  const worktrees = studio.locator('[data-sd-git-log] [data-sd-git-ref="worktree"]')
  await expect(worktrees).toHaveCount(2)
  await pick("Execution scope", "Local")
  await expect(worktrees).toHaveCount(1)
  await expect(worktrees).toContainText("feat/recent-files")
  await pick("Execution scope", "Worktree")
  await expect(worktrees).toHaveCount(2)
  await button("Docs & MCP").click()
  await expect(studio.locator("[data-sd-git-repo]")).toContainText("sodium-mcp")
  await expect(pin).toHaveCount(0)
  await button("Sodium Core").click()
  await tab("Diff").click()
  await pin.press("Enter")
  await expect(pin).toHaveCount(0)
  const note = studio.getByRole("textbox", { name: "Review comment" })
  await note.fill("Check Unicode whitespace")
  await button("Queue comment").click()
  await expect(note).toHaveValue("")
  await expect(studio.getByRole("list", { name: "Attachments" })).toContainText("Review · Check Unicode whitespace")
  await expect(button("Commit")).toBeDisabled()
  await expect(studio.locator("[data-sd-agent-rail]")).toBeVisible()
  await expect(button("Sodium Core")).toHaveAttribute("aria-pressed", "true")
  await button("Terminal").press("Space")
  const terminal = studio.getByRole("region", { name: "Integrated terminal" })
  await expect(terminal).toContainText("$ pnpm test search")
  await tab("dev").click()
  await expect(terminal).toContainText("pnpm dev")
  await tab("agent").click()
  await expect(terminal).toContainText("wt/search-spec")
  await tab("tests").click()
  await button("Docs & MCP").click()
  await expect(button("Fix search spacing")).toBeHidden()
  await expect(terminal).toContainText("16 tools checked")
  await expect(review).toContainText("src/tools.ts")
  await button("Audit guide navigation").click()
  await button("Labs").click()
  await expect(button("Audit guide navigation")).toBeHidden()
  await expect(terminal).toContainText("pnpm bench spring")
  await expect(picker("Execution scope")).toHaveText("Remote")
  await button("Docs & MCP").click()
  await expect(studio.getByRole("heading", { name: "Audit guide navigation" })).toBeVisible()
  await button("Sodium Core").click()
  await button("Close terminal").press("Enter")
  await expect(button("Terminal")).toBeFocused()
  await expect(button("Terminal")).toHaveAttribute("aria-pressed", "false")
  await sidebar.press("Space")
  await expect(button("New thread")).toBeHidden()
  await sidebar.press("Enter")
  await button("Reasoning").press("Enter")
  await expect(studio.getByText(/The index and the search box share/)).toBeVisible()
  await button("Reasoning").press("Enter")
  await button("Ran details").press("Space")
  await expect(studio.getByText(/Expected "salt lake"/)).toBeVisible()
  await button("Ran details").press("Space")

  const discard = button("Discard: src/search.test.ts #1")
  await discard.press("Space")
  await expect(discard).toBeFocused()
  await expect(totals(diff)).toHaveText(["+2", "−1"])
  await expect(totals(button("Fix search spacing"))).toHaveText(["+2", "−1"])
  await expect(review).toContainText("1 pending")
  await button("Approve: Apply search updates").press("Enter")
  await expect(studio.locator("[data-sd-agent-request]")).toBeFocused()
  await expect(studio.locator("[data-sd-plan-footer]")).toHaveText("3 of 4 complete")
  await expect(button("Keep: src/search.ts #1")).toHaveAttribute("aria-pressed", "true")
  await expect(discard).toHaveAttribute("aria-pressed", "true")
  await discard.press("Space")
  await button("Approve: Apply search updates").press("Space")
  await expect(studio.locator("[data-sd-plan-footer]")).toHaveText("4 of 4 complete")
  await expect(review).toContainText("Complete")
  await expect(studio.locator('[data-slot="thinking-indicator"][data-state="active"]')).toHaveCount(0)
  await expect(button("Fix search spacing").locator('[data-slot="status-glyph"]')).toHaveAttribute(
    "data-status",
    "complete",
  )

  const segment = studio.locator("[data-sd-context-segment]").last()
  const original = await segment.elementHandle()
  await prompt.fill('Test "North   Star"')
  await prompt.press("Enter")
  await expect(prompt).toHaveValue("")
  await expect(studio.locator('[data-slot="message"][data-from="user"]')).toHaveCount(2)
  await expect(button("Approve: Add search test 2")).toBeVisible()
  await expect(studio.locator("[data-sd-agent-sent]")).toHaveText("Review · Check Unicode whitespace")
  await expect(studio.getByRole("list", { name: "Attachments" })).toHaveCount(0)
  assert.ok((await tokens()) > before)
  assert.ok(await segment.evaluate((node, previous) => node === previous, original), "Preserve meter segments")
  await original?.dispose()
  const patch = studio.getByRole("group", { name: "src/search.test.ts #2" })
  await expect(patch).toContainText('toBe("north star")')
  assert.ok(await patch.evaluate((node) => node.scrollWidth <= node.clientWidth))
  await radio("All changes").press("ArrowLeft")
  await expect(review.locator('[data-slot="diff-review-hunk"]')).toHaveCount(1)
  await button("Keep all").press("Enter")
  await expect(studio.locator("[data-sd-plan-footer]").last()).toHaveText("2 of 2 complete")
  await radio("All changes").click()
  await expect(review.locator('[data-decision="kept"]')).toHaveCount(3)

  await prompt.fill("Draft for search")
  await button("Update install guide").click()
  await expect(studio.getByRole("heading", { name: "Update install guide" })).toBeVisible()
  await expect(studio.locator("[data-sd-agent-branch]")).toContainText("docs/quickstart")
  await expect(picker("Execution scope")).toHaveText("Local")
  await expect(prompt).toHaveValue("")
  await expect(review).toContainText("docs/start.md")
  assert.equal(await tokens(), 5100)
  await button("Fix search spacing").click()
  await expect(prompt).toHaveValue("Draft for search")
  await expect(picker("Execution scope")).toHaveText("Worktree")
  await expect(review.locator('[data-decision="kept"]')).toHaveCount(3)

  await button("Commit").click()
  await expect(review).toContainText("Kept changes committed.")
  await expect(button("Fix search spacing")).toHaveAttribute("aria-description", /Committed/)
  await expect(button("Fix search spacing")).not.toContainText("+")
  await expect(diff).not.toContainText("+")
  await button("Open PR").click()
  await expect(button("PR #418")).toBeDisabled()
  await tab("Git").click()
  await expect(studio.getByRole("option").first()).toContainText("Fix search spacing")
  await tab("Diff").click()
  await button("Terminal").click()
  await expect(terminal).toContainText("3 committed")
  await button("Close terminal").click()

  await button("Settings").click()
  await toggle("Prevent sleep while agents run").click()
  await radio("Detailed").click()
  await toggle("Desktop notifications").press("Space")
  await toggle("Double sidebar layout").press("Space")
  await expect(studio.locator("[data-sd-agent-rail]")).toBeHidden()
  await expect(picker("Space")).toHaveText("Sodium Core")
  await pick("Space", "Labs")
  await expect(button("Tune spring curves")).toBeVisible()
  await pick("Space", "Sodium Core")
  await expect(prompt).toHaveValue("Draft for search")
  await button("Settings").click()
  await expect(radio("Detailed")).toBeChecked()
  await expect(toggle("Desktop notifications")).not.toBeChecked()
  await expect(toggle("Prevent sleep while agents run")).not.toBeChecked()
  await toggle("Double sidebar layout").click()
  await expect(studio.locator("[data-sd-agent-rail]")).toBeVisible()
  await button("Git").click()
  await studio.getByRole("textbox", { name: "Default base branch" }).fill("dev")
  await toggle("Auto-review before commit").click()
  await toggle("Create branch from detached worktree").click()
  await button("Worktrees").click()
  await toggle("Isolate parallel threads in worktrees").click()
  await button("Handoff to local: Pin recent files").click()
  await button("Clean up: Fix sidebar links").click()
  await expect(studio.locator("[data-sd-agent-page]")).not.toContainText("fix/guide-links")
  await button("MCP").click()
  await toggle("postgres").click()
  await expect(toggle("postgres")).toBeChecked()
  await expect(studio.locator("[data-sd-agent-page]")).toContainText("stdio")
  await button("Environments").click()
  await radio("Remote").click()
  await expect(studio.locator("[data-sd-agent-page]")).toContainText(".codex/environment.toml")
  await button("Skills").click()
  await button("Global").click()
  await expect(toggle("extract-taste")).toBeHidden()
  await toggle("sodium-cli").click()
  await button("Settings").click()
  await button("Skills settings").click()
  await expect(toggle("sodium-cli")).toBeChecked()
  await toggle("Auto-route project skills").click()
  await toggle("improve-ui").click()
  await button("Skills").click()
  await expect(toggle("improve-ui")).not.toBeChecked()
  await button("Automations").click()
  await button("Paused").click()
  await expect(studio.locator("[data-sd-agent-job]")).toHaveCount(1)
  await button("Run now: Dependency & token audit").click()
  await expect(studio.getByText("Paused · Passed just now")).toBeVisible()
  await toggle("Dependency & token audit").click()
  await expect(studio.locator("[data-sd-agent-job]")).toHaveCount(0)
  await button("Active").click()
  await expect(studio.locator("[data-sd-agent-job]")).toHaveCount(3)
  await button("New automation").click()
  await expect(studio.getByRole("textbox", { name: "Automation name" })).toBeFocused()
  await expect(button("Create automation")).toBeDisabled()
  await studio.getByRole("textbox", { name: "Automation name" }).fill("Check new guides")
  await studio.getByRole("textbox", { name: "Instructions" }).fill("Test the guide samples.")
  await pick("Target project", "guides")
  await studio.getByRole("textbox", { name: "Schedule" }).fill("Friday at 09:00")
  await button("Create automation").click()
  await expect(toggle("Check new guides")).toBeChecked()
  await button("Run now: Check new guides").click()
  await expect(studio.locator("[data-sd-agent-job]").first()).toContainText("Passed just now")
  await button("Threads").click()

  await button("Fleet").click()
  const lane = (column: string) => studio.locator(`[data-slot="fleet-board-lane"][data-column="${column}"]`)
  await expect(lane("queued")).toContainText("Check code samples")
  await expect(lane("running")).toContainText("Pin recent files")
  await expect(lane("review")).toContainText("Fix sidebar links")
  await expect(lane("done")).toContainText("Audit focus rings")
  const lanes = await studio
    .locator('[data-slot="fleet-board-lane"]')
    .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect()))
  assert.equal(lanes.length, 4)
  assert.ok(lanes.every((lane, index) => lane.y === lanes[0].y && (!index || lane.x >= lanes[index - 1].right)))
  await sidebar.click()
  await button("New task").press("Enter")
  await studio.getByRole("textbox", { name: "Task title" }).fill("Verify redirects")
  await button("Create task").click()
  const created = button("Verify redirects")
  await expect(lane("queued")).toContainText("Verify redirects")
  await expect(created).toHaveAttribute("aria-description", /Queued, remote/)
  await button("Start Verify redirects").press("Enter")
  await expect(created).toHaveAttribute("data-status", "running")
  await lane("running").getByText("Verify redirects").dragTo(lane("review"))
  await expect(created).toHaveAttribute("data-status", "waiting")
  await button("Approve Verify redirects").click()
  await expect(created).toHaveAttribute("data-status", "complete")
  await expect(lane("done")).toContainText("Verify redirects")
  await button("Reopen Verify redirects").click()
  await expect(created).toHaveAttribute("data-status", "pending")
  await expect(lane("queued")).toContainText("Verify redirects")
  await button("Open thread for Verify redirects").click()
  await expect(studio.getByRole("heading", { name: "Verify redirects" })).toBeVisible()
  await expect(prompt).toBeFocused()
  await button("Fleet").click()
  await button("Approve Fix sidebar links").click()
  await expect(lane("done")).toContainText("Fix sidebar links")
  await expect(lane("review")).not.toContainText("Fix sidebar links")
  await button("Open thread for Fix sidebar links").click()
  await expect(studio.getByRole("heading", { name: "Fix sidebar links" })).toBeVisible()
  await expect(button("Commit")).toBeEnabled()
  await button("New thread").click()
  await expect(prompt).toBeFocused()
  await expect(box).toHaveCSS("outline-style", "none")
  await expect(prompt).toHaveValue("")
  await expect(studio.locator('[data-slot="message"]')).toHaveCount(0)
  await expect(studio.getByRole("heading", { name: "What should we build?" })).toBeVisible()
  await expect(studio.locator('[data-slot="context-usage-meter"]')).toHaveCount(0)
  await expect(review).toBeHidden()
  await diff.click()
  await expect(review).toContainText("No changes proposed.")
  await button("Close workbench").press("Space")
  await expect(diff).toBeFocused()
  await expect(picker("Execution scope")).toHaveText("Remote")
  await expect(studio.locator("[data-sd-agent-branch]")).toContainText("dev")
  await pick("Execution scope", "Worktree")
  await prompt.fill("Plan the migration")
  await prompt.press("Enter")
  await expect(studio.getByRole("heading", { name: "Plan the migration" })).toBeVisible()
  await expect(studio.locator('[data-slot="tool-call"]')).toHaveCount(1)
  await expect(studio.locator('[data-slot="approval-request"]')).toBeVisible()
  await expect(review).toContainText("NOTES.md")
  await expect(review).toContainText("Plan the migration")
  assert.ok(await studio.evaluate((node) => node.scrollWidth <= node.clientWidth))
  await button("New thread").click()
  await button("Test search edge cases").click()
  await expect(review).toContainText("src/search.test.ts")
  await expect(review).toContainText("expect(normalize")
  await expect(picker("Mode")).toHaveText("Goal")
  await button("Fix search spacing").click()
  await expect(prompt).toHaveValue("Draft for search")
  await pick("Mode", "Plan")
  await prompt.press("Enter")
  await expect(picker("Mode")).toHaveText("Goal")
  await expect(studio.getByText("Proposed plan", { exact: true })).toBeVisible()
  await expect(review.locator('[data-slot="diff-review-hunk"]')).toHaveCount(0)
  await pick("Permissions", "Auto")
  await prompt.fill("Apply the plan")
  await prompt.press("Enter")
  await expect(review.locator('[data-decision="kept"]')).toHaveCount(1)
  await expect(button("Commit")).toBeEnabled()
  await button("Commit").press("Space")
  await expect(review).toContainText("Kept changes committed.")

  await page.setViewportSize(studioViewport)
  await expect(studio).toBeVisible()
}

async function checkStudioPhone(page: Page) {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto("/preview?example=agent-studio")
  const studio = page.locator('[data-slot="agent-studio"]')
  await expect(studio.locator("[data-sd-agent-shell]")).toHaveAttribute("data-layout", "phone")
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await studio.locator("[data-sd-approval-actions] button").last().click()
  await expect(studio.locator("[data-sd-approval-actions]")).toHaveCount(0)
  await studio.getByRole("button", { name: "Toggle sidebar" }).click()
  const close = studio.getByRole("button", { name: "Close sidebar" })
  await expect(close).toBeFocused()
  await close.press("Enter")
  await expect(close).toHaveCount(0)
  await expect(studio.getByRole("button", { name: "Toggle sidebar" })).toBeFocused()
}

async function checkTemplateStage(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/templates/agent-studio")
  const canvas = page.locator(".template-viewport-canvas")
  await expect.poll(() => canvas.evaluate((node) => (node as HTMLElement).offsetWidth)).toBe(390)
  await page.setViewportSize({ width: 1280, height: 800 })
  await expect.poll(() => canvas.evaluate((node) => (node as HTMLElement).offsetWidth)).toBe(1920)
  const expand = page.getByRole("button", { name: "Expand Agent Studio full page" })
  await expand.click()
  const region = page.getByRole("region", { name: "Agent Studio full page" })
  await expect(region).toBeVisible()
  await expect
    .poll(async () => {
      const box = await region.boundingBox()
      return box && [Math.round(box.width), Math.round(box.height)]
    })
    .toEqual([1280, 800])
  await page.keyboard.press("Escape")
  await expect(region).toHaveCount(0)
  await expect(expand).toBeFocused()
  await expand.click()
  await page.getByRole("button", { name: "Exit full page" }).click()
  await expect(region).toHaveCount(0)
  await expect(expand).toBeFocused()
  await page.goto("/templates#saas-landing")
  await expect(page).toHaveURL("/templates/saas-landing")
}

async function checkStudioActivity(page: Page) {
  await page.setViewportSize(studioViewport)
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/preview?example=agent-studio")
  const studio = page.locator('[data-slot="agent-studio"]')
  const button = (name: string) => studio.getByRole("button", { name, exact: true })
  const indicator = studio.locator('[data-sd-conversation-content] > [data-slot="thinking-indicator"]:last-child')
  const live = indicator.locator("[data-sd-thinking-orb]")
  const elapsed = indicator.locator("[data-sd-number-readable]")
  await expect(studio.locator('[data-slot="thinking-indicator"][data-state="active"]')).toHaveCount(1)
  await expect(indicator).toHaveAttribute("data-variant", "mutation")
  await expect(indicator).toHaveAttribute("data-phase", "verifying")
  await expect(indicator.locator("[data-sd-thinking-readable]")).toHaveText("Verifying search edge cases")
  await expect(live).toBeInViewport()
  await expect(studio.locator('[data-sd-agent-status] [data-slot="status-glyph"]')).toBeVisible()
  await expect(studio.locator('[data-sd-agent-thread]:not(:has([data-slot="status-glyph"]))')).toHaveCount(0)
  const delegates = studio.locator('[data-sd-agent-delegate] [data-slot="status-glyph"]')
  assert.deepEqual(await delegates.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-status"))), [
    "complete",
    "running",
  ])
  await expect(delegates.first()).toHaveCSS("stroke-width", "1.5px")
  assert.ok(
    await studio.evaluate((node) => {
      const arcs = [...node.querySelectorAll('[data-slot="status-glyph"][data-status="running"] [data-sd-glyph-arc]')]
      return (
        arcs.length > 0 &&
        arcs.every((arc) =>
          arc
            .getAnimations()
            .some(
              (animation) =>
                animation.playState === "running" && (animation as CSSAnimation).animationName === "sd-spin",
            ),
        )
      )
    }),
    "Running status glyphs should spin when motion is enabled",
  )
  const frame = () => live.evaluate((node: HTMLCanvasElement) => node.toDataURL())
  const initial = await frame()
  await expect.poll(async () => (await frame()) !== initial).toBe(true)
  const seconds = await elapsed.textContent()
  await expect(elapsed).not.toHaveText(seconds!)
  const advanced = parseInt((await elapsed.textContent())!)
  await button("Pin recent files").click()
  await expect(indicator).toHaveAttribute("data-phase", "thinking")
  await expect(indicator.locator("[data-sd-thinking-readable]")).toHaveText("Inspect the file picker")
  await button("Fix search spacing").click()
  await expect(indicator).toHaveAttribute("data-phase", "verifying")
  assert.ok(parseInt((await elapsed.textContent())!) >= advanced)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect.poll(() => studio.evaluate(runningAnimations)).toBe(0)
  const still = await frame()
  await live.evaluate(async () => {
    for (let i = 0; i < 8; i++) await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  })
  assert.ok((await frame()) === still, "Reduced motion must freeze the activity orb")
  assert.equal(await studio.evaluate(runningAnimations), 0)
}

async function checkStudioTrace(page: Page) {
  await page.setViewportSize(studioViewport)
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/preview?example=agent-studio")
  const studio = page.locator('[data-slot="agent-studio"]')
  const trace = studio.getByRole("region", { name: "Execution inspector" })
  const button = (name: string) => studio.getByRole("button", { name, exact: true })
  const tab = (name: string) => studio.getByRole("tab", { name, exact: true })
  const radio = (name: string) => trace.getByRole("radio", { name, exact: true })
  const queue = button("Needs you: Fix search spacing — Apply search updates")
  const detail = trace.locator("[data-block-inspector]")
  const code = detail.locator("code")
  await tab("Trace").click()
  await expect(trace).toHaveCSS("border-top-width", "0px")
  await expect(trace).toHaveCSS("border-radius", "0px")
  await expect(trace.locator("[data-execution-stats] dd")).toHaveText(["48 s", "13", "18.6K", "3"])
  await expect(radio("Lanes")).toBeChecked()
  await expect(trace.locator("[data-execution-axis] > span")).toHaveText(["0 ms", "12 s", "24 s", "36 s", "48 s"])
  await expect(detail.locator("h3")).toHaveText("Apply search updates")
  await expect(button("Approve run")).toBeInViewport()
  const arc = trace.locator('[data-status="running"] [data-sd-glyph-arc]').first()
  await expect(arc).toHaveCSS("animation-name", "none")
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await expect(arc).toHaveCSS("animation-name", "sd-spin")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect.poll(() => trace.evaluate(runningAnimations)).toBe(0)
  await radio("Model").click()
  await expect(trace.locator("[data-execution-span]")).toHaveCount(1)
  await expect(detail).toContainText("3.4K in · 410 out")
  await radio("Agent").click()
  await expect(trace.locator("[data-execution-span]")).toHaveCount(3)
  await button("Test mixed case (Pi · DeepSeek V4.1)").press("Space")
  await expect(detail).toContainText("4.9K")
  await radio("All").click()
  await radio("Waterfall").click()
  const tree = trace.getByRole("treegrid", { name: "Execution trace" })
  const parent = tree.getByRole("row").filter({ hasText: "Test mixed case" })
  await expect(parent).toHaveAttribute("aria-selected", "true")
  await parent.locator('[data-slot="waterfall-indicator"]').click()
  await expect(tree.getByText("Write edge cases")).toBeHidden()
  await parent.press("ArrowRight")
  await expect(tree.getByText("Write edge cases")).toBeVisible()
  await radio("Tool").click()
  await expect(tree.getByRole("rowheader")).toHaveCount(8)
  await tree.getByText("Ran pnpm test search").click()
  const payloads = ["$ pnpm test search", "8 passed (1.2s) · normalize collapses spaces"]
  await expect(code).toHaveText(payloads)
  for (const [index, label] of ["Copy input", "Copy output"].entries()) {
    await button(label).press("Enter")
    await expect(button(label)).toHaveAttribute("data-state", "copied")
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), payloads[index])
  }
  await radio("Gate").click()
  await expect(code.first()).toContainText("2 files (+6 −1)")
  await button("Approve run").press("Enter")
  await expect(code.last()).toHaveText("2 kept")
  await expect(queue).toHaveCount(0)
  await expect(studio.locator("[data-sd-plan-footer]")).toHaveText("4 of 4 complete")
  await expect(studio.locator("[data-sd-agent-request]")).toHaveText("2 kept")
  await expect(button("Approve run")).toHaveCount(0)
  await tab("Diff").click()
  await expect(button("Keep: src/search.ts #1")).toHaveAttribute("aria-pressed", "true")
  await button("Keep: src/search.test.ts #1").press("Enter")
  await expect(queue).toBeVisible()
  await tab("Trace").click()
  await expect(code.first()).toHaveText("1 file (+4 −0)\nsrc/search.test.ts")
  await button("Reject run").click()
  await expect(queue).toHaveCount(0)
  await expect(code.last()).toHaveText("1 kept · 1 discarded")
  await expect(studio.locator("[data-sd-plan-footer]")).toHaveText("3 of 4 complete")
  await tab("Diff").click()
  await expect(button("Keep: src/search.ts #1")).toHaveAttribute("aria-pressed", "true")
  await expect(button("Discard: src/search.test.ts #1")).toHaveAttribute("aria-pressed", "true")
  await button("Fleet").click()
  await expect(studio.locator('[data-slot="fleet-board-lane"][data-column="done"]')).toContainText("Fix search spacing")
}

async function checkStudioQueue(page: Page) {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/preview?example=agent-studio")
  const studio = page.locator('[data-slot="agent-studio"]')
  const button = (name: string) => studio.getByRole("button", { name, exact: true })
  const queue = studio.getByRole("region", { name: "Needs you" })
  const count = queue.locator("[data-sd-number-readable]")
  const badge = button("Threads").locator("[data-sd-agent-badge]")
  const search = button("Needs you: Fix search spacing — Apply search updates")
  const links = button("Needs you: Fix sidebar links — Update the theme link")
  await expect(count).toHaveText("2")
  await expect(badge).toHaveText("2")
  await expect(queue.getByRole("button")).toHaveCount(2)
  await expect(search).toContainText("sodium")
  await expect(links).toContainText("docs-site")
  await button("Labs").click()
  await expect(queue).toBeHidden()
  await expect(badge).toHaveCount(0)
  await button("Sodium Core").click()
  await button("Fix sidebar links").click()
  await button("Fleet").click()
  await button("Toggle sidebar").press("Enter")
  await search.press("Enter")
  await expect(button("Threads")).toHaveAttribute("aria-current", "page")
  await expect(button("Fix search spacing")).toHaveAttribute("aria-current", "page")
  const request = studio.locator("[data-sd-agent-request]")
  await expect(request).toBeFocused()
  await expect(request).toBeInViewport()
  await button("Approve: Apply search updates").press("Enter")
  await expect(search).toBeHidden()
  await expect(count).toHaveText("1")
  await expect(badge).toHaveText("1")
  await expect(links).toBeVisible()
  await button("Keep: src/search.ts #1").press("Space")
  await expect(count).toHaveText("2")
  await button("Deny: Apply search updates").click()
  await expect(count).toHaveText("1")
  await button("Fleet").click()
  await button("Toggle sidebar").press("Space")
  await expect(links).toBeVisible()
  await button("Approve Fix sidebar links").click()
  await expect(queue).toBeHidden()
  await expect(badge).toHaveCount(0)
  await expect(studio.locator("[data-sd-flip-exit]")).toHaveCount(0)

  await page.emulateMedia({ reducedMotion: "reduce" })
  await button("Threads").click()
  const prompt = studio.getByRole("textbox", { name: "Prompt" })
  for (const text of ["Test tabs", "Test newlines", "Test mixed whitespace"]) {
    await prompt.fill(text)
    await prompt.press("Enter")
  }
  await expect(count).toHaveText("1")
  await expect(request).toHaveCount(4)
  await studio.getByRole("log", { name: "Conversation" }).press("End")
  await expect(request.nth(1)).not.toBeInViewport()
  await button("Pin recent files").click()
  await button("Needs you: Fix search spacing — Add search test 2").press("Space")
  await expect(request.nth(1)).toBeFocused()
  await expect(request.nth(1)).toBeInViewport({ ratio: 1 })
  await button("Deny: Add search test 2").click()
  await expect(count).toHaveText("1")
  await expect(queue).toContainText("Add search test 3")
  assert.equal(await studio.evaluate(runningAnimations), 0)
}

async function checkStudioPanes(page: Page) {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto("/preview?example=agent-studio")
  const studio = page.locator('[data-slot="agent-studio"]')
  const handle = studio.getByRole("separator", { name: "Resize workbench" })
  const panes = [
    ["Toggle sidebar", "[data-sd-agent-sidebar]", true],
    ["Toggle workbench", "[data-sd-agent-review]", true],
    ["Terminal", "[data-sd-agent-terminal]", false],
  ] as const
  const transitions = await studio.evaluateHandle(
    (node, selectors) => {
      const properties: string[] = []
      node.addEventListener("transitionrun", (event) => {
        if (event instanceof TransitionEvent && event.target instanceof Element && event.target.matches(selectors))
          properties.push(event.propertyName)
      })
      return properties
    },
    panes.map(([, selector]) => selector).join(","),
  )
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    await page.emulateMedia({ reducedMotion })
    for (const [name, selector, initial] of panes) {
      const toggle = studio.getByRole("button", { name, exact: true })
      for (const open of [!initial, initial]) {
        await toggle.press("Enter")
        await expect(toggle).toHaveAttribute("aria-pressed", String(open))
        if (reducedMotion === "reduce") assert.equal(await studio.evaluate(runningAnimations), 0)
        await expect(studio.locator(selector)).toBeVisible({ visible: open })
        if (name === "Toggle workbench") await expect(handle).toBeVisible({ visible: open })
        await studio.evaluate(async (node) => {
          await Promise.allSettled(
            node
              .getAnimations({ subtree: true })
              .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
              .map((animation) => animation.finished),
          )
        })
        assert.deepEqual(
          await transitions.evaluate((properties) => properties.splice(0).sort()),
          reducedMotion === "reduce" ? [] : ["opacity", "transform"],
          `${name} ${open ? "enter" : "exit"} with ${reducedMotion}`,
        )
        await expect(studio.locator('[data-slot="conversation"]')).toHaveAttribute("data-pinned", "")
      }
    }
  }
  await transitions.dispose()
  await page.emulateMedia({ reducedMotion: "no-preference" })
  const dock = studio.locator("[data-sd-agent-dock]")
  await studio.getByRole("button", { name: "Toggle workbench" }).press("Enter")
  await dock.evaluate((node) => {
    const [motion] = node.getAnimations()
    motion.pause()
  })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect.poll(() => dock.evaluate((node) => node.getAnimations().length)).toBe(0)
  await expect(studio.locator("[data-sd-agent-review]")).toBeHidden()
}

function runningAnimations(node: Element) {
  return node.getAnimations({ subtree: true }).filter((animation) => animation.playState === "running").length
}

async function checkStudioStarters(page: Page) {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto("/preview?example=agent-studio")
  const studio = page.locator('[data-slot="agent-studio"]')
  await expect(studio).toBeVisible()
  await page.emulateMedia({ reducedMotion: "reduce" })
  await studio.getByRole("button", { name: "New thread" }).click()
  assert.equal(await studio.evaluate(runningAnimations), 0)
  const hero = studio.locator("[data-sd-agent-welcome]")
  const heading = hero.getByRole("heading", { name: "What should we build?" })
  await expect(heading).toBeVisible()
  await expect(heading).toHaveCSS("font-size", "32px")
  await expect(heading).toHaveCSS("font-weight", "600")
  await expect(hero.getByRole("button")).toHaveText([
    "Test search edge cases",
    "Audit checkout mobile",
    "Trace parity failures",
  ])
  await expect(studio.locator('[data-slot="thinking-indicator"], [data-slot="context-usage-meter"]')).toHaveCount(0)
  const composer = studio.locator("[data-sd-agent-dock]")
  await expect(composer).toHaveCSS("width", "672px")
  await expect(composer.getByRole("combobox")).toHaveText([/gpt-6.3-astra/, "Medium", "Goal", "Worktree", "Approval"])
  await studio.getByRole("button", { name: "Audit checkout mobile" }).click()
  await expect(studio.locator('[data-slot="diff-review"]')).toContainText("min-height: 44px")
  await expect(composer.getByRole("meter", { name: "Context" })).toBeVisible()
  await studio.getByRole("button", { name: "New thread" }).click()
  await studio.getByRole("button", { name: "Trace parity failures" }).click()
  await expect(studio.locator("[data-sd-agent-plan]")).toContainText("Compare DOM and agent snapshots")
  await studio.getByRole("button", { name: "Needs you: Trace parity failures — Review proposed plan" }).click()
  await expect(studio.getByRole("textbox", { name: "Prompt" })).toBeFocused()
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
  await expect(library.getByRole("button", { name: "Cancel removal", exact: true })).toBeFocused()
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

  const ticks = timeline.locator("[data-execution-axis] > span")
  await expect(ticks).toHaveText(["0 ms", "1.05 s", "2.1 s", "3.15 s", "4.2 s"])
  const positions = await ticks.evaluateAll((entries) => entries.map((entry) => entry.getBoundingClientRect().x))
  for (const [index, position] of positions.entries()) {
    const expected = positions[0] + ((positions[4] - positions[0]) * index) / 4
    assert.ok(Math.abs(position - expected) <= 1)
  }
  await variant.getByRole("radio", { name: "Waterfall" }).click()
  const waterfall = variant.getByRole("treegrid", { name: "Execution trace" })
  await expect(waterfall.getByRole("row", { selected: true })).toContainText("Wait for agents")
  await waterfall.getByRole("rowheader", { name: "Analyze metrics" }).click()
  await variant.getByRole("radio", { name: "Lanes" }).click()
  await expect(timeline.getByRole("button", { name: "Analyze metrics (Analysis agent)" })).toHaveAttribute(
    "aria-pressed",
    "true",
  )
  assert.ok(
    await timeline.evaluate((el) => el.scrollWidth <= el.parentElement!.clientWidth + 1),
    "The shared axis fits the desktop work area",
  )
  const scroll = variant.locator("[data-execution-lanes-scroll]")
  await scroll.evaluate((node) => {
    node.style.width = "12rem"
  })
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
  assert.ok(accessible, "A constrained pane scrolls locally, keeping lane headings and hit targets readable")
  await scroll.evaluate((node) => node.style.removeProperty("width"))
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

type PreviewPage = { page: Page; errors: string[] }

async function checkPreview({ page, errors }: PreviewPage, item: (typeof components)[number]) {
  if (usesClipboard(item.name)) await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  if (item.name === "agent-studio") await page.setViewportSize(studioViewport)
  await page.goto(itemHref(item), { waitUntil: "domcontentloaded" })
  const demoPart = stage(page).locator("[data-slot]").first()
  await demoPart.waitFor({ state: "attached" })
  assert.equal(await page.locator(".preview-example").count(), 0, "Do not duplicate the live playground")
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
  if (frameworkExamples.has(item.name)) {
    const demoNode = await demoPart.elementHandle()
    for (const framework of ["solid", "react"] as const) {
      await choose(page, framework)
      assert.ok(
        await demoPart.evaluate((node, previous) => node === previous, demoNode),
        `${item.name}: playground remounted`,
      )
    }
    await demoNode.dispose()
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
    const icons = stage(page).locator('[data-slot="copy-button"][data-state="idle"] [data-sd-copy-icon="idle"]')
    assert.ok(await icons.count(), "Copy icon must be present")
    for (const icon of await icons.all()) {
      assert.equal(await icon.evaluate((el) => getComputedStyle(el).opacity), "1", "Copy glyph must be visible")
    }
  }
  if (item.showcase) await checkBlockLayout(page, item)
  const steps = JSON.parse(await page.locator("#agent-steps").inputValue())
  assert.deepEqual(steps, contract?.demo.steps ?? [], `${item.name}: published demo steps differ`)
  if (steps.length) {
    const before = item.showcase ? await page.evaluate(readStageText) : undefined
    const beforeState = item.showcase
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
    if (item.showcase) {
      const afterState = await page.evaluate(() =>
        JSON.stringify(
          window
            .sodiumAgent!.snapshot()
            .filter((e) => !e.offPage)
            .map(({ ref: _ref, ...entry }) => entry),
        ),
      )
      assert.ok(
        (await page.evaluate(readStageText)) !== before ||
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
      await expect.poll(() => page.evaluate(readStageText), { timeout: 10_000 }).toBe(before)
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
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^import \{ defineConfig \} from "vite"\n/)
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
  if (item.name === "reorder-list") {
    const grip = await stage(page).locator("[data-sd-reorder-grip]").first().boundingBox()
    const last = await stage(page).locator('[data-slot="reorder-list-item"]').last().boundingBox()
    await page.mouse.move(grip!.x + grip!.width / 2, grip!.y + grip!.height / 2)
    await page.mouse.down()
    await page.mouse.move(grip!.x + grip!.width / 2, last!.y + last!.height / 2 + 4, { steps: 8 })
    await page.mouse.up()
    await expect(stage(page).locator('[data-slot="reorder-list-item"]').last()).toHaveAttribute("data-id", "test")
  }
  if (item.name === "interactive-metric-card") {
    const metric = stage(page).locator('[data-slot="animated-number"] [data-sd-number-readable]')
    const total = Number((await metric.textContent())!.replaceAll(",", ""))
    const chart = stage(page).getByRole("slider", { name: "Completed runs by day" })
    await chart.focus()
    await chart.press("Home")
    let sum = 0
    for (let day = 0; day < 7; day++) {
      sum += Number(await metric.textContent())
      await chart.press("ArrowRight")
    }
    assert.equal(sum, total, "The bars must add up to the headline")
    await chart.blur()
    await expect(metric).toHaveText("1,284")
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
    assert.equal(await stage(page).getByRole("progressbar", { name: "Connecting" }).getAttribute("aria-valuenow"), null)
  }
  if (item.name === "collapsible-stack") {
    assert.equal(await stage(page).locator('[data-slot="collapsible-stack-item"]').count(), 3)
    assert.ok(await stage(page).getByRole("button", { name: "Undo" }).isVisible())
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
    const queue = stage(page)
    assert.ok(await queue.getByRole("button", { name: "Retry launch-film.mp4" }).isVisible())
    await queue.locator('input[type="file"]').setInputFiles([
      { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("notes") },
      { name: "cover.txt", mimeType: "text/plain", buffer: Buffer.from("cover") },
    ])
    await queue.getByRole("button", { name: "Cancel notes.txt" }).click()
    await queue.getByRole("button", { name: "Remove notes.txt" }).click()
    await expect(queue.getByRole("progressbar", { name: /cover\.txt/ })).toBeVisible()
    await expect(queue.getByText("notes.txt")).toHaveCount(0)
  }
  if (item.name === "mosaic-reveal") await checkMosaicReveal(page)
  if (item.name === "git-history") await checkGitHistory(page)
  if (item.name === "design-preview") await checkDesignPreview(page)
  if (item.name === "feedback-roadmap") await checkFeedbackRoadmap(page)
  if (item.name === "fleet-board") await checkFleetBoard(page)
  if (item.name === "agent-studio") await checkAgentStudio(page)
  if (item.name === "prompt-library") await checkPromptLibrary(page)
  if (item.name === "avatar") await checkCollaboratorAvatars(page)
  if (item.name === "execution-inspector") await checkParallelExecution(page)
  if (item.name === "context-usage-meter") await checkContextCompaction(page)
  if (item.name === "progress") {
    for (const value of [0, 25, 60, 100]) {
      await page.locator('.inspector [aria-label="value"]').click()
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
  assert.deepEqual(errors, [])
}

async function checkInput(page: Page) {
  await page.goto("/components/input")
  const input = stage(page).locator('[data-slot="input"]')
  await input.fill("Retained value")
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
  await page.goto("/components/dialog#example")
  await page.locator(".viewer-source .code-body").waitFor()
  const copy = page.getByRole("button", { name: "Copy prompt", exact: true })
  await copy.click()
  const prompt = await page.evaluate(() => navigator.clipboard.readText())
  assert.match(prompt, /Complete example/)
  assert.match(prompt, /\/input\.json/)
  await page.goto("/components/input#variant-with-button")
  const variant = page.locator("#variant-with-button")
  await variant.locator(".variant-code-toggle").click()
  await variant.getByRole("button", { name: /install prompt/ }).click()
  const variantPrompt = await page.evaluate(() => navigator.clipboard.readText())
  assert.match(variantPrompt, /\/button\.json/)
  assert.match(variantPrompt, /\/input\.json/)
}

async function checkSelect(page: Page) {
  await page.goto("/components/select")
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

const openPanel = async (page: Page, name: "Menu" | "Basket") => {
  await page
    .getByRole("banner")
    .getByRole("button", { name: name === "Menu" ? "Menu" : /^Basket/, exact: true })
    .click()
}

async function checkThemeToggle(page: Page) {
  await openPanel(page, "Menu")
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

const segment = (page: Page, group: string, name: string) =>
  page.getByRole("group", { name: group, exact: true }).getByRole("button", { name, exact: true })
const tiles = (page: Page) => page.locator("[data-shelf-link]")
const tile = (page: Page, href: string) => page.locator(`[data-shelf-link][href="${href}"]`)

async function checkBasket(page: Page) {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/components?q=dog+ear")
  await page.evaluate(() => {
    localStorage.setItem("sodium:component-bookmarks", '["split-flap","removed-item"]')
    localStorage.setItem("sodium-frames/favorites", "split-flap")
  })
  await page.reload()
  const trigger = page.getByRole("banner").getByRole("button", { name: /^Basket/ })
  const basket = page.getByRole("region", { name: "Basket" })
  await expect(trigger).toHaveAccessibleName("Basket, 2 pieces")
  const add = page.getByRole("button", { name: "Add Dog-Ear Bookmark to basket" })
  await add.click()
  await expect(add).toHaveAttribute("aria-pressed", "true")
  await expect(trigger).toHaveAccessibleName("Basket, 3 pieces")
  await page.reload()
  await expect(add).toHaveAttribute("aria-pressed", "true")
  await trigger.click()
  const box = (await basket.boundingBox())!
  assert.ok(box.x >= 0 && box.x + box.width <= 320, "The basket must fit a 320px screen")
  await basket.getByRole("button", { name: "Copy command" }).click()
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe("npx sodium-mcp add component:split-flap dog-ear-bookmark frame:split-flap --framework react --tokens css")
  await basket.getByRole("button", { name: "Remove Dog-Ear Bookmark" }).click()
  await expect(add).toHaveAttribute("aria-pressed", "false")
  await expect(basket.getByRole("listitem")).toHaveCount(2)
  await page.keyboard.press("Escape")
  await expect(basket).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await trigger.click()
  await basket.getByRole("button", { name: "Empty basket" }).click()
  await expect(basket).toContainText("Your basket is empty")
  await expect(trigger).toHaveAccessibleName("Basket")
  await page.reload()
  await expect(tiles(page)).toHaveCount(1)
  await expect(trigger).toHaveAccessibleName("Basket")
  await page.setViewportSize({ width: 1280, height: 844 })
  await page.goto("/frames/kiln-turn")
  await page.getByRole("button", { name: "Add to basket" }).click()
  await expect(trigger).toHaveAccessibleName("Basket, 1 piece")
  await expect(page.getByRole("button", { name: "In your basket" })).toHaveAttribute("aria-pressed", "true")
}

async function checkBar(page: Page) {
  const bar = page.getByRole("banner")
  const main = bar.getByRole("navigation", { name: "Main", exact: true })
  const down = (top: number) => page.evaluate((top) => scrollTo({ top, behavior: "instant" }), top)
  const dotUnder = (target: Locator) =>
    expect
      .poll(async () => {
        const [dot, box] = [(await page.locator(".bar-dot").boundingBox())!, (await target.boundingBox())!]
        return Math.abs(dot.x + dot.width / 2 - box.x - box.width / 2)
      }, "The dot should sit under the current name")
      .toBeLessThan(2)
  for (const width of [1280, 390]) {
    const wide = width > 760
    await page.setViewportSize({ width, height: 844 })
    await page.goto("/blocks")
    await expect(tiles(page).first()).toBeAttached()
    await expect(main).toBeVisible({ visible: wide })
    if (wide) await dotUnder(main.getByRole("link", { name: "Library" }))
    await down(1400)
    await expect(main).toBeHidden()
    const kind = wide
      ? bar.getByRole("button", { name: "Interface", exact: true })
      : bar.getByRole("combobox", { name: "Kind" })
    await expect(kind).toBeVisible()
    await dotUnder(kind)
    if (wide) {
      await bar.getByRole("searchbox").fill("nothing matches this")
      await expect(page.locator(".showcase-empty")).toBeVisible()
      await expect(bar.getByRole("searchbox"), "A short list must not take the filter away").toBeFocused()
      await bar.getByRole("searchbox").fill("")
      await bar.getByRole("button", { name: "Motion", exact: true }).click()
    } else await kind.selectOption("motion")
    await expect(page).toHaveURL("/motion")

    await page.goto("/blocks/navbar")
    await expect(page.locator(".component-api")).toBeAttached()
    await down(700)
    await expect(bar.getByRole("link", { name: "Back from Navbar" })).toBeVisible()
    await bar.getByRole("button", { name: "Add Navbar to basket" }).click()
    await expect(bar.getByRole("button", { name: "Basket, 1 piece" })).toBeVisible()
    await bar.getByRole("button", { name: "Add Navbar to basket" }).click()
    await bar.getByRole("link", { name: "Back from Navbar" }).click()
    await expect(page).toHaveURL("/blocks")

    await page.goto("/docs")
    await page.getByRole("heading", { name: "Theming and styling" }).evaluate((node) => node.scrollIntoView())
    const section = bar.getByRole("button", { name: "Theming and styling, back to top" })
    await dotUnder(section)
    await section.click()
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)

    await openPanel(page, "Menu")
    const menu = page.getByRole("group", { name: "Menu", exact: true })
    await expect(menu.getByRole("link", { name: "Docs", exact: true })).toBeFocused()
    await page.mouse.click(width / 2, 830)
    await expect(menu).toHaveCount(0)
    await openPanel(page, "Menu")
    await menu.getByRole("link", { name: "Playground", exact: true }).click()
    await expect(page).toHaveURL("/playground")
    await expect(menu).toHaveCount(0)
    const small = await bar
      .locator(".site-tools button")
      .evaluateAll((all) => all.filter((node) => node.getBoundingClientRect().width < 44).length)
    assert.equal(small, 0, "Every button in the bar needs a 44px target")
  }
}

async function checkBench(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/components")
  await page.getByRole("button", { name: /^Show \d+ more/ }).click()
  const count = await tiles(page).count()
  assert.ok(count > 48, "Show more must add to the list")
  await expect(tiles(page).nth(48)).toBeFocused()
  const link = tiles(page).nth(50)
  const href = (await link.getAttribute("href"))!
  await link.evaluate((node) => node.scrollIntoView({ block: "center" }))
  const top = await page.evaluate(() => scrollY)
  const returned = async () => {
    await expect(tiles(page)).toHaveCount(count)
    await expect
      .poll(async () => Math.abs((await page.evaluate(() => scrollY)) - top), {
        message: "Going back should return to the same place on the shelf",
      })
      .toBeLessThan(4)
  }
  await link.click()
  await expect(page).toHaveURL(href)
  const list = page.getByRole("navigation", { name: "Library items" })
  await expect(list.locator('[aria-current="page"]')).toHaveAttribute("href", href)
  await expect(list.locator(".bench-place")).toHaveText(`51 / ${components.length}`)
  await page.goBack()
  await returned()
  await link.click()
  await list.getByRole("link", { name: "Library", exact: true }).click()
  await expect(page).toHaveURL("/components")
  await returned()

  await page.goto("/library?kind=interface")
  await page.getByRole("searchbox", { name: "Filter items" }).fill("terminal")
  const results = await tiles(page).evaluateAll((links) => links.map((node) => node.getAttribute("href")))
  assert.ok(results.length > 1, "The filter needs a few results to step through")
  await tiles(page).first().click()
  await expect(list.locator(".bench-place")).toHaveText(`1 / ${results.length}`)
  await list.getByRole("link", { name: /^Next: / }).click()
  await expect(page).toHaveURL(results[1]!)
  await list.getByRole("link", { name: "Results" }).click()
  await expect(page).toHaveURL("/library?kind=interface&q=terminal")
  await page.locator('.shelf-media [data-slot="agent-studio"]').waitFor()

  await page.goto("/primitives/distribution")
  await page.locator(".primitive-code .code-body").waitFor()
  await page.keyboard.press("/")
  const find = page.getByRole("searchbox", { name: "Find in the library" })
  await expect(find).toBeFocused()
  await find.fill("kiln turn")
  await find.press("Enter")
  await expect(page).toHaveURL("/frames/kiln-turn")
}

async function checkPrimitives(page: Page) {
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto("/primitives#copy-control")
    await expect(page).toHaveURL("/primitives/copy-control")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Copy Control")
    await expect(page.locator(".primitive-stage").getByRole("button", { name: "Copy link" })).toBeVisible()
    await expect(page.locator(".primitive-code .code-body")).toContainText("export function attachCopy")
    await page.getByRole("button", { name: "Source", exact: true }).click()
    await expect(page.locator(".primitive-code .code-body")).toContainText("copyButtonPrimitive = ")
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  const consumer = page.locator(".item-relations").getByRole("link", { name: "Copy Button", exact: true })
  await consumer.click()
  await expect(page).toHaveURL("/components/copy-button")
}

async function countSounds(page: Page) {
  await page.addInitScript(() => {
    let played = 0
    const node = AudioBufferSourceNode.prototype
    const start = Object.getOwnPropertyDescriptor(node, "start")!.value as (this: AudioNode, when?: number) => void
    node.start = function (when) {
      Object.assign(window, { played: ++played })
      start.call(this, when)
    }
  })
  const played = () => page.evaluate(() => (window as unknown as { played?: number }).played ?? 0)
  const heard = async (count: number, act: () => Promise<unknown>) => {
    const before = await played()
    await act()
    await expect.poll(async () => (await played()) - before).toBe(count)
  }
  return { played, heard }
}

async function checkMotions(page: Page) {
  const { played, heard } = await countSounds(page)
  const example = page.locator(".motion-stage")
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    await page.emulateMedia({ reducedMotion })
    await page.goto("/motion")
    await tile(page, "/primitives/flick").hover()
    await expect(page.locator('[data-collection-key="primitive:flick"] [role=switch]')).toHaveAttribute(
      "aria-checked",
      "true",
    )
    assert.equal(await played(), 0, "The shelf must stay silent until its Sound switch is on")
    await page.getByRole("switch", { name: "Sound on hover" }).click()
    await heard(1, () => tile(page, "/primitives/move").hover())

    await page.goto("/primitives/flick")
    const flick = example.getByRole("switch", { name: "Notifications" })
    await heard(1, () => flick.click())
    await expect(flick).toHaveAttribute("aria-checked", "true")
    await page.getByRole("switch", { name: "Sound", exact: true }).click()
    await heard(0, () => flick.click())
    await heard(1, () => page.getByRole("button", { name: /^Play On/ }).click())
    await heard(0, () => flick.click())
    await page.getByRole("switch", { name: "Sound", exact: true }).click()

    await page.goto("/primitives/glide")
    await example.getByRole("radio", { name: "Day" }).focus()
    await heard(1, () => page.keyboard.press("ArrowRight"))
    await expect(example.getByRole("radio", { name: "Week" })).toBeChecked()

    await page.goto("/primitives/grow")
    await heard(1, () => example.getByRole("button", { name: "Share" }).click())
    await expect(example.getByRole("button", { name: "Export" })).toBeVisible()
    await heard(1, () => page.keyboard.press("Escape"))
    await expect(example.getByRole("button", { name: "Export" })).toBeHidden()

    await page.goto("/primitives/refuse")
    await heard(1, () => example.getByRole("button", { name: "Unlock" }).click())
    await expect(example.getByRole("status")).toHaveText("Wrong code. Try 2468.")

    await page.goto("/primitives/leave")
    await heard(1, () => example.getByRole("button", { name: "Remove Boarding pass" }).click())
    await expect(example.getByRole("listitem")).toHaveCount(2)
    await heard(1, () => example.getByRole("button", { name: "Undo" }).click())
    await expect(example.getByRole("listitem").nth(1)).toContainText("Boarding pass")
    const pace = () =>
      example
        .getByRole("listitem")
        .first()
        .evaluate((row) => Number.parseFloat(getComputedStyle(row).transitionDuration))
    const normal = await pace()
    await page.getByRole("switch", { name: "Slow" }).click()
    await expect.poll(async () => Math.round((await pace()) / normal)).toBe(4)

    await page.goto("/primitives/move")
    await heard(1, () => example.getByRole("button", { name: "Move Sunscreen to the top" }).click())
    await expect(example.getByRole("listitem").first()).toContainText("Sunscreen")

    await page.goto("/primitives/hold")
    const hold = example.getByRole("button")
    await hold.focus()
    await heard(2, async () => {
      await page.keyboard.down("Space")
      await expect(hold).toHaveAttribute("data-state", "confirmed")
      await page.keyboard.up("Space")
    })

    await page.goto("/primitives/interface-sounds")
    await heard(1, () => example.getByRole("switch", { name: "Notifications" }).click())
    await heard(1, () => example.getByRole("tab", { name: "Month" }).click())
    await page.goto("/primitives/flap")
    await example.getByRole("button", { name: "Next message" }).click()
    await expect(example.getByRole("img")).toHaveAccessibleName("BUILD PASSED")
    await expect.poll(played).toBeGreaterThan(reducedMotion === "reduce" ? 0 : 8)
  }
}

async function checkCarriedMotions(page: Page) {
  const { heard } = await countSounds(page)
  const example = page.locator(".motion-stage")
  const middle = async (target: Locator) => {
    const { x, y, width, height } = (await target.boundingBox())!
    return { x: x + width / 2, y: y + height / 2 }
  }

  const repeatMidway = async (button: Locator, newest: "first" | "last") => {
    const jump = await button.evaluate(async (control: HTMLElement, edge) => {
      const list = control.getRootNode() as ShadowRoot
      const press = () => {
        const input = control.closest("form")?.querySelector("input")
        if (input) input.value = "Once more"
        control.click()
      }
      press()
      for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame)
      const row = list.querySelector(`li:${edge}-child`)!
      const before = row.getBoundingClientRect()
      press()
      await Promise.resolve()
      const after = row.getBoundingClientRect()
      return Math.hypot(after.x - before.x, after.y - before.y)
    }, newest)
    assert.ok(jump < 1.5, `A row jumped ${jump}px when the next one came early`)
  }

  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    const moves = reducedMotion === "no-preference"
    await page.emulateMedia({ reducedMotion })

    await page.goto("/primitives/snap")
    const size = example.getByRole("slider", { name: "Text size" })
    await size.focus()
    await heard(1, () => page.keyboard.press("ArrowLeft"))
    await expect(example.getByRole("status")).toHaveText("Small")
    const knob = example.locator(".track i")
    const rail = example.locator(".track > div")
    await expect.poll(() => rail.evaluate((el) => el.getAnimations().length)).toBe(0)
    const held = await middle(knob)
    await page.mouse.move(held.x, held.y)
    await heard(3, async () => {
      await page.mouse.down()
      await page.mouse.move(held.x + 125, held.y, { steps: 12 })
      await page.mouse.up()
    })
    await expect(example.getByRole("status")).toHaveText("Large")
    await expect.poll(async () => Math.round((await middle(knob)).x - held.x)).toBe(116)

    await page.goto("/primitives/pull")
    const sheet = example.getByRole("group", { name: "Your seat" })
    const handle = example.getByRole("button", { name: "Close" })
    await heard(1, () => example.getByRole("button", { name: "Your seat" }).click())
    await expect(handle).toBeFocused()
    const settled = () => sheet.evaluate((el) => el.getAnimations().length === 0)
    await expect.poll(settled).toBe(true)
    const grip = await middle(handle)
    await page.mouse.move(grip.x, grip.y)
    await page.mouse.down()
    await page.mouse.move(grip.x, grip.y + 20, { steps: 4 })
    await page.waitForTimeout(120)
    await heard(0, () => page.mouse.up())
    await expect(sheet).toHaveAttribute("data-open")
    await expect.poll(async () => Math.round((await middle(handle)).y - grip.y)).toBe(0)
    await page.mouse.move(grip.x, grip.y)
    await page.mouse.down()
    await page.mouse.move(grip.x, grip.y + 80, { steps: 4 })
    await heard(1, () => page.mouse.up())
    await expect(sheet).toBeHidden()
    await expect(example.getByRole("button", { name: "Your seat" })).toBeFocused()

    await page.goto("/primitives/drop")
    const receipt = example.getByRole("button", { name: "Receipt" })
    const march = example.locator(".place").nth(1)
    const from = await middle(receipt)
    const to = await middle(march)
    await page.mouse.move(from.x, from.y)
    await heard(2, async () => {
      await page.mouse.down()
      await page.mouse.move(to.x, to.y, { steps: 6 })
      await page.mouse.up()
    })
    await expect(example.getByRole("status")).toHaveText("Filed in March")
    await expect(march.getByRole("button", { name: "Receipt" })).toBeFocused()
    await heard(1, () => page.keyboard.press("Enter"))
    await expect(example.getByRole("status")).toHaveText("Back in the inbox")
    if (moves) {
      const caught = await receipt.evaluate((item: HTMLElement) => {
        item.click()
        const fall = item.getAnimations().find((animation) => "animationName" in animation)!
        fall.pause()
        fall.currentTime = Number(fall.effect!.getComputedTiming().duration) * 0.8
        const before = item.getBoundingClientRect()
        const x = before.x + before.width / 2
        const y = before.y + before.height / 2
        item.setPointerCapture = () => {}
        item.dispatchEvent(new PointerEvent("pointerdown", { clientX: x, clientY: y, bubbles: true }))
        const after = item.getBoundingClientRect()
        return Math.hypot(after.x + after.width / 2 - x, after.y + after.height / 2 - y)
      })
      assert.ok(caught < 1.5, `A receipt caught in the air jumped ${caught}px`)
    }

    await page.goto("/primitives/unfold")
    const delivery = example.getByRole("button", { name: "Delivery" })
    await heard(1, () => delivery.click())
    await expect(example.getByText("Arrives Thursday")).toBeVisible()
    await heard(3, () => delivery.click({ clickCount: 3 }))
    await expect(delivery).toHaveAttribute("aria-expanded", "false")
    await expect(example.getByText("Arrives Thursday")).toBeHidden()

    await page.goto("/primitives/arrive")
    await heard(1, () => example.getByRole("button", { name: "Check mail" }).click())
    await expect(example.getByRole("listitem").first()).toHaveText("Lunch moved to one")

    if (moves) await repeatMidway(example.getByRole("button", { name: "Check mail" }), "first")

    await page.goto("/primitives/send")
    const message = example.getByRole("textbox", { name: "Message" })
    await message.fill("Hello")
    await heard(1, () => message.press("Enter"))
    await message.fill("Again")
    await heard(1, () => message.press("Enter"))
    await expect(message).toBeFocused()
    await expect(example.getByRole("listitem").nth(2)).toHaveText("Hello")
    await expect(example.getByRole("listitem").nth(3)).toHaveText("Again")
    if (moves) await repeatMidway(example.getByRole("button", { name: "Send" }), "last")

    await page.goto("/primitives/reply")
    await heard(2, async () => {
      await example.getByRole("button", { name: "Ask" }).click()
      await expect(example.getByRole("img", { name: "Typing" })).toBeVisible()
      await expect(example.getByText("Until ten.")).toBeVisible()
    })
    await expect(example.getByRole("img", { name: "Typing" })).toHaveCount(0)

    await page.goto("/primitives/tally")
    const total = example.getByRole("img")
    await heard(4, async () => {
      await example.getByRole("button", { name: "Give $25" }).click({ clickCount: 3 })
      await example.getByRole("button", { name: "Undo" }).click()
    })
    await expect(total).toHaveAccessibleName("$1,334")
    const shown = () =>
      total.evaluate((root) =>
        [...root.children]
          .map((cell) => {
            const strip = cell.firstElementChild
            if (!strip) return cell.textContent
            const { top, height } = cell.getBoundingClientRect()
            return String(((top - strip.getBoundingClientRect().top) / height).toFixed(1)).replace(/^1?(\d)\.0$/, "$1")
          })
          .join(""),
      )
    await expect.poll(shown).toBe("$1,334")

    await page.goto("/primitives/turn")
    await heard(1, () => example.getByRole("button", { name: "Next" }).click())
    await expect(example.locator("article").first()).toHaveAttribute("inert")
    await heard(1, () => example.getByRole("button", { name: "Back" }).click())
    await heard(0, () => example.getByRole("button", { name: "Back" }).click({ force: true }))
    await expect(example.locator("article").first()).not.toHaveAttribute("inert")

    await page.goto("/primitives/ring")
    await heard(0, async () => {
      await example.getByRole("button", { name: "Start" }).click()
      await example.getByRole("button", { name: "Pause" }).click()
    })
    await expect(example.getByRole("status")).toHaveText("Paused")
    const drain = () => example.locator("circle").evaluate((circle) => circle.getAnimations()[0]!.playState)
    assert.equal(await drain(), "paused")
    await heard(1, async () => {
      await example.getByRole("button", { name: "Resume" }).click()
      await expect(example.getByRole("status")).toHaveText("Tea is ready")
    })
  }
}

async function checkShelf(page: Page) {
  await page.goto("/blocks/portfolio")
  const suggestion = page.locator('.not-found a[href="/templates/portfolio"]')
  await suggestion.waitFor()
  assert.equal(await stage(page).count(), 0)
  await suggestion.click()
  await stage(page).waitFor()
  assert.equal(new URL(page.url()).pathname, "/templates/portfolio")
  await page.goto("/?intro=0")
  await page.locator(".home-showcase").scrollIntoViewIfNeeded()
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

  const expectFit = async () =>
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url())
  for (const [path, items, noun] of [
    ["/components", components, "components"],
    ["/blocks", blocks, "blocks"],
  ] as const) {
    await page.setViewportSize({ width: 1280, height: 844 })
    await page.goto(path)
    const total = page.locator(".showcase-total")
    await expect(total).toHaveText(String(items.length))
    const media = page.locator(".shelf-media").first()
    await media.locator("[data-slot]").first().waitFor()
    await checkPreviewTheme(page, ".shelf-media")
    for (const group of new Set(items.map(groupOf))) {
      const topic = segment(page, "Topic", group)
      await topic.click()
      await expect(topic).toHaveAttribute("aria-pressed", "true")
      await expect(total).toHaveText(String(items.filter((item) => groupOf(item) === group).length).padStart(2, "0"))
      await topic.click()
    }
    await page.setViewportSize({ width: 320, height: 720 })
    await expectFit()
    await segment(page, "View", "List").click()
    await expect(page.locator(".shelf-media")).toHaveCount(0)
    await expectFit()
    const target = items.find((item) => item.name === (noun === "blocks" ? "research-workbench" : "input"))!
    await page.getByRole("searchbox", { name: "Filter " + noun }).fill(target.title)
    await expect(tile(page, itemHref(target))).toBeVisible()
    await page.getByRole("button", { name: "Clear filter" }).click()
    await expect(total).toHaveText(String(items.length))
  }

  await page.setViewportSize({ width: 1280, height: 844 })
  await page.goto("/library")
  await expect(page.locator(".ask-tile").first()).toBeAttached()
  await segment(page, "Kind", "Motion").click()
  await expect(page).toHaveURL("/motion")
  await expect(page.getByRole("group", { name: "Size" })).toHaveCount(0)
  await segment(page, "Kind", "Frames").click()
  await expect(page).toHaveURL("/frames/")
  await segment(page, "Size", "Piece").click()
  await expect(page).toHaveURL("/frames/?size=piece")
  await segment(page, "Kind", "Interface").click()
  await expect(page).toHaveURL("/components")
  await segment(page, "Size", "Part").click()
  await expect(page).toHaveURL("/primitives")
  await segment(page, "Kind", "All").click()
  await expect(page).toHaveURL("/library?size=part")
  await segment(page, "Size", "Any size").click()
  await expect(page).toHaveURL("/library")
  await segment(page, "Topic", "Agent app").click()
  await expect(page).toHaveURL("/library?group=Agent+app")
  await expect(tile(page, "/templates/agent-studio")).toBeVisible()
  for (const [old, current] of [
    ["/library?group=Blocks", "/blocks"],
    ["/frames/?set=screen-moves", "/frames/?group=Screen+moves"],
    ["/components?group=Buttons+%26+actions&view=index", "/components?group=Actions+%26+confirmation&view=index"],
  ] as const) {
    await page.goto(old)
    await expect(page).toHaveURL(current)
  }
  await expect(tiles(page)).toHaveCount(components.filter((item) => groupOf(item) === "Actions & confirmation").length)

  const navigation = page.getByRole("navigation", { name: "Main", exact: true })
  const links = navigation.getByRole("link")
  assert.deepEqual(await links.allTextContents(), ["Library", "Playground", "Docs"])
  assert.equal(await navigation.getByRole("link", { name: "Library" }).getAttribute("href"), "/library")
  const geometry = () => links.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().toJSON()))
  const positions = await geometry()
  await expect(navigation.locator('[aria-current="page"]')).toHaveText("Library")
  await navigation.getByRole("link", { name: "Docs" }).hover()
  assert.deepEqual(await geometry(), positions)
  await page.goto("/components")
  await expect(page.locator(".showcase-total")).toHaveText(String(components.length))
  await page.evaluate(() => document.fonts.ready)
  const label = await tiles(page).first().boundingBox()
  const bar = await page.locator(".shelf-bar").boundingBox()
  assert.ok(
    label && bar && label.y > bar.y + bar.height && label.y + label.height < 844,
    "First row labels must be in view below the toolbar",
  )

  await page.setViewportSize({ width: 980, height: 820 })
  const filter = segment(page, "Topic", "Form fields & editing")
  const position = await filter.boundingBox()
  await filter.click()
  assert.deepEqual(await filter.boundingBox(), position, "Changing the result count moved the filter under the pointer")

  await page.goto("/components/button")
  await checkPreviewTheme(page, ".stage-demo")
}

async function checkHoverCard(page: Page) {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto("/components/hover-card#variant-time-zones")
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

async function checkRecipes(page: Page) {
  const demo = page.locator(".recipe-page .recipe-stage")
  const checkWidth = async () => {
    await page.evaluate(() => document.fonts.ready)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url())
  }
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto("/recipes")
    await page.locator(".recipe-grid").waitFor()
    await checkWidth()
    for (const slug of ["multi-select-summary", "email-validation", "async-button-feedback"]) {
      await page.locator(`.recipe-cover[href="/recipes/${slug}"]`).click()
      await page.locator(".recipe-source pre").first().waitFor()
      await checkWidth()
      if (slug === "multi-select-summary") {
        const trigger = demo.getByRole("combobox", { name: "Languages" })
        await trigger.click()
        await page.getByRole("option", { name: "Spanish" }).click()
        await page.keyboard.press("Escape")
        await expect(trigger).toHaveText("English, Japanese")
      } else if (slug === "email-validation") {
        await demo.getByRole("button", { name: "Send invite" }).click()
        await demo.getByText("Enter your work email.").waitFor()
        const input = demo.getByRole("textbox", { name: "Work email" })
        await input.fill("person")
        await demo.getByText("Enter an email like ada@company.com.").waitFor()
        await input.fill("person@example.com")
        await expect(input).not.toHaveAttribute("aria-invalid", "true")
      } else {
        const run = demo.getByRole("button", { name: "Run checks" })
        await run.click()
        await expect(run).toBeDisabled()
        await expect(demo.getByRole("status")).toHaveText("2 of 12 checks failed")
        await expect(run).toBeEnabled()
      }
      await page.locator(".recipe-header").getByRole("link", { name: "Recipes" }).click()
      await page.locator(".recipe-grid").waitFor()
    }
  }
}

async function checkGitHub(page: Page) {
  const repo = "https://github.com/hluaguo/sodium"
  await page.setViewportSize({ width: 1280, height: 844 })
  await page.goto("/")
  await openPanel(page, "Menu")
  const header = page.getByRole("banner").getByRole("link", { name: "Star on GitHub 1,234 stars" })
  assert.equal(await header.getAttribute("href"), repo)
  await page.setViewportSize({ width: 390, height: 844 })
  for (const section of [".home-finale", ".footer"]) {
    const link = page.locator(section).getByRole("link", { name: /GitHub/ })
    assert.equal(await link.getAttribute("href"), repo)
    assert.equal(await link.getAttribute("target"), "_blank")
  }
  assert.equal(
    await page.locator(".home-hero").getByRole("link", { name: "Explore library" }).getAttribute("href"),
    "/library",
  )
  await page.goto("/components/button")
  const source = page.getByRole("link", { name: "Source", exact: true })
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
  const chrome = await page.locator(".site-chrome").boundingBox()
  const action = await invite.boundingBox()
  assert.ok(chrome && action && action.y >= chrome.y + chrome.height, "The star invitation covers the navigation")
  await page.reload()
  await copy.click()
  await copy.waitFor()
  assert.equal(await invite.count(), 0, "A second copy must not ask for another star")
}

async function checkFramePages(page: Page) {
  await page.setViewportSize({ width: 1280, height: 844 })
  await page.goto("/frames/#/photo-essay")
  await expect(page).toHaveURL("/frames/photo-essay")
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Photo Essay")
  await page.reload()
  await expect(heading).toHaveText("Photo Essay")
  const list = page.getByRole("navigation", { name: "Library items" })
  await list.getByRole("link", { name: "Library", exact: true }).click()
  await expect(page).toHaveURL("/frames/?size=whole")
  await segment(page, "Size", "Any size").click()
  await expect(page).toHaveURL("/frames/")
  const film = tiles(page).nth(30)
  const href = (await film.getAttribute("href"))!
  await film.evaluate((node) => node.scrollIntoView({ block: "center" }))
  const top = await page.evaluate(() => scrollY)
  assert.ok(top > 0, "Choose a piece further down so that Back has a place to return to")
  await film.click()
  await expect(page).toHaveURL(href)
  await page.goBack()
  await expect(page).toHaveURL("/frames/")
  await expect
    .poll(async () => Math.abs((await page.evaluate(() => scrollY)) - top), {
      message: "Back should return to the same place in the gallery",
    })
    .toBeLessThan(4)
}

async function watch(page: Page): Promise<PreviewPage> {
  const errors: string[] = []
  await page.route("https://api.github.com/repos/hluaguo/sodium", (route) =>
    route.fulfill({ json: { stargazers_count: 1234 } }),
  )
  page.on("pageerror", (error) => errors.push(error.stack ?? error.message))
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) errors.push(message.text())
  })
  await page.addInitScript(() => localStorage.setItem("sodium:framework", "react"))
  return { page, errors }
}

const it = test.extend<{ fresh: PreviewPage; reused: PreviewPage }, { workerPage: PreviewPage }>({
  workerPage: [
    async ({ browser }, use) => {
      const context = await browser.newContext({ baseURL: siteUrl, reducedMotion: "reduce" })
      await use(await watch(await context.newPage()))
      await context.close()
    },
    { scope: "worker" },
  ],
  reused: async ({ workerPage }, use) => {
    workerPage.errors.length = 0
    await use(workerPage)
  },
  fresh: async ({ page }, use) => use(await watch(page)),
})

async function checkLateList(page: Page) {
  let releaseList!: () => void
  const listReleased = new Promise<void>((resolve) => (releaseList = resolve))
  await page.route(/\/bench-list-[^/]+\.js$/, async (route) => {
    await listReleased
    await route.continue()
  })
  const pageLoaded = page.waitForResponse(/\/component-docs-[^/]+\.js$/)
  await page.goto(siteUrl + "/components/resizable", { waitUntil: "commit" })
  await (await pageLoaded).finished()
  await page.evaluate(async () => {
    for (let i = 0; i < 60; i++) await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  })
  releaseList()
  await expect(stage(page).getByRole("separator", { name: "Resize files panel" })).toHaveAttribute(
    "aria-valuenow",
    "35",
  )
}

it.use({ reducedMotion: "reduce" })

const withoutErrors =
  (check: (page: Page) => Promise<void>) =>
  async ({ fresh }: { fresh: PreviewPage }) => {
    await check(fresh.page)
    assert.deepEqual(fresh.errors, [])
  }

it.describe("shared", () => {
  for (const width of [412, 1440])
    it(`item pages keep their title in place while loading at ${width}px`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height: 900 } })
      const waiting = await context.newPage()
      const ready = await context.newPage()
      await waiting.route(/\.js$/, (route) => route.abort())
      const selectors = [
        ".logo",
        ".bench-back",
        ".bench-place",
        ".bench-kind",
        ".bench-title h1",
        ".lede",
        ...(width > 760
          ? ['.site-nav [aria-current="page"]', ".basket-button-label", ".bench-take .code", ".component-sources"]
          : []),
      ]
      const read = async (page: Page, selector: string) => {
        await page.evaluate(() => document.fonts.ready)
        const target = page.locator(selector)
        return { text: await target.innerText(), box: (await target.boundingBox())! }
      }
      for (const path of ["/components/button", "/blocks/navbar", "/templates/agent-studio", "/primitives/flick"]) {
        await waiting.goto(siteUrl + path)
        await ready.goto(siteUrl + path)
        await expect(ready.locator(".bench-work > *").first()).toBeAttached()
        for (const selector of selectors) {
          const before = await read(waiting, selector)
          const after = await read(ready, selector)
          expect(before.text, path + " " + selector).toBe(after.text)
          for (const side of ["x", "y", "width", "height"] as const)
            expect(Math.abs(before.box[side] - after.box[side]), `${path} ${selector} ${side}`).toBeLessThanOrEqual(1)
        }
        await expect(waiting.locator(".bench-take")).toBeVisible({ visible: width > 760 })
      }
      await context.close()
    })
  it("item demos work when the library list loads last", withoutErrors(checkLateList))
  it("shelf", withoutErrors(checkShelf))
  it("basket", withoutErrors(checkBasket))
  it("bar", withoutErrors(checkBar))
  it("bench", withoutErrors(checkBench))
  it("primitives", withoutErrors(checkPrimitives))
  it("motion recipes", withoutErrors(checkMotions))
  it("agent studio phone", withoutErrors(checkStudioPhone))
  it("template stage", withoutErrors(checkTemplateStage))
  it("motion recipes in use", withoutErrors(checkCarriedMotions))
  it("recipes", withoutErrors(checkRecipes))
  it(
    "foundations",
    withoutErrors((page) => checkFoundations(page, siteUrl)),
  )
  it("github", withoutErrors(checkGitHub))
  it("frame pages", withoutErrors(checkFramePages))
})

const pageChecks: Record<string, Record<string, (page: Page) => Promise<void>>> = {
  "saas-landing": { "metric selection and billing": checkSaasLanding },
  "product-landing": { "shared finish and quote": checkProductLanding },
  "event-landing": { "program navigation and calendar": checkEventLanding },
  "agent-studio": {
    "desktop starters": checkStudioStarters,
    "inline activity": checkStudioActivity,
    "trace decisions": checkStudioTrace,
    "needs you": checkStudioQueue,
    "pane motion": checkStudioPanes,
  },
  input: { input: checkInput, "demo dependencies": checkDemoDependencies },
  select: { select: checkSelect },
  "hover-card": { "hover-card": checkHoverCard },
}

for (const item of uiItems)
  it.describe(item.name, () => {
    if (usesClipboard(item.name)) it("preview", ({ fresh }) => checkPreview(fresh, item))
    else it("preview", ({ reused }) => checkPreview(reused, item))
    for (const [name, check] of Object.entries(pageChecks[item.name] ?? {})) it(name, withoutErrors(check))
  })
