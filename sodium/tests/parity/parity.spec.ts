import { test, type Browser, type Page, type TestInfo } from "@playwright/test"
import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import { getItem, type Framework } from "../../registry/registry.ts"
import { parityDist, parityNames, updateCases } from "./build.ts"
import { parityUrl as base } from "./serve.ts"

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
  const agent = (window as unknown as { agent: { snapshot(): { offPage?: boolean }[] } }).agent
  const entries = agent.snapshot()
  const inUnmountOrder = entries.filter((entry) => entry.offPage).map((entry) => JSON.stringify(strip(entry)))
  return [JSON.stringify(strip(entries.filter((entry) => !entry.offPage)), null, 1), ...inUnmountOrder.toSorted()].join(
    "\n",
  )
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
      for (const video of document.querySelectorAll('[data-slot="media-link-video"]')) {
        const rect = video.getBoundingClientRect()
        const visible = rect.bottom >= 0 && rect.top <= innerHeight && rect.right >= 0 && rect.left <= innerWidth
        if (visible === video.hasAttribute("data-offscreen")) return false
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

async function dragThumbPastBothEnds(page: Page, name: string) {
  const input = page.getByRole("slider", { name })
  const thumb = page.locator('[data-slot="slider-thumb"]').filter({ has: input })
  const track = page.locator('[data-slot="slider-track"]').filter({ has: input })
  const rail = (await track.boundingBox())!
  for (const grab of [-6, 6])
    for (const [edge, value] of [
      [rail.x + rail.width + 48, "100"],
      [Math.max(0, rail.x - 48), "0"],
    ] as const) {
      await input.focus()
      await input.press("Home")
      for (let step = 0; step < 5; step++) await input.press("PageUp")
      assert.equal(await input.inputValue(), "50")
      const box = (await thumb.boundingBox())!
      await page.mouse.move(box.x + box.width / 2 + grab, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(edge, box.y + box.height / 2, { steps: 4 })
      await page.mouse.up()
      assert.equal(await input.inputValue(), value, `${name} grabbed ${grab}px off center must reach ${value}`)
    }
}

async function open(page: Page, name: string) {
  const section = page.locator(`[data-example="${name}"]`)
  const steps = getItem(name)?.steps
  if (name === "agent-studio") {
    await section.getByRole("tab", { name: "Trace", exact: true }).click()
    const trace = section.getByRole("region", { name: "Execution inspector" })
    const radio = (name: string) => trace.getByRole("radio", { name, exact: true })
    const details = trace.locator("[data-block-inspector]")
    assert.ok(await radio("Lanes").isChecked())
    assert.equal(await trace.locator("[data-execution-axis] > span").count(), 5)
    assert.deepEqual(await details.locator("code").allTextContents(), [
      "2 files (+6 −1)\nsrc/search.ts\nsrc/search.test.ts",
      "Awaiting human approval",
    ])
    await trace.getByRole("button", { name: "Normalize input (Claude · Opus 5.5)" }).press("Enter")
    await details.getByText("+8.0 s → +42.0 s · 34 s").waitFor()
    await radio("Waterfall").click()
    const rows = trace.getByRole("row")
    await rows.filter({ hasText: "Edit normalize()" }).click()
    await details.getByText("Edit normalize()", { exact: true }).waitFor()
    assert.match((await details.locator("code").last().textContent())!, /\+  const q = text.replace/)
    await radio("Tool").click()
    assert.equal(await trace.getByRole("rowheader").count(), 8)
    await radio("Lanes").click()
    assert.equal(await trace.locator("[data-execution-span]").count(), 8)
    assert.equal(await details.locator("h3").textContent(), "Edit normalize()")
    await radio("All").click()
    await section.getByRole("tab", { name: "Diff", exact: true }).click()
  }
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
  if (steps?.length) {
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
    }, steps)
    assert.ok(result.ok, `${name}: ${result.error?.message}`)
    if (name === "ai-chat") {
      await section.getByText("it looks like night").waitFor()
      await section.locator('[aria-busy="true"]').waitFor({ state: "detached" })
      await section.getByRole("button", { name: "Letter about my deposit Failed" }).click()
      await section.getByRole("alert").getByText("The connection closed").waitFor()
      await section.getByRole("button", { name: "The 2027 eclipse Needs your approval" }).click()
      await section.getByRole("button", { name: "Deny: Save eclipse-tarifa.ics" }).click()
      await section.getByText("look up at 10:44").waitFor()
      await section.locator('[aria-busy="true"]').waitFor({ state: "detached" })
    }
    if (name === "saas-landing") {
      await section.getByRole("button", { name: "Confirm plan" }).click()
      await section.getByText(/Team selected for annual billing/).waitFor()
      assert.ok(await section.getByRole("radio", { name: "Team" }).isChecked())
      assert.equal(await section.getByRole("button", { name: "Annual" }).getAttribute("aria-pressed"), "true")
    }
    if (name === "product-landing") {
      await section.getByRole("button", { name: "Configure · $848" }).waitFor()
      await section.getByRole("button", { name: "Download quote" }).click()
      const message = section.getByText("Quote downloaded")
      await message.waitFor()
      await section.getByRole("radio", { name: "Silver", exact: true }).first().click()
      await message.waitFor({ state: "hidden" })
      await section.getByRole("button", { name: "Configure · $788" }).waitFor()
    }
    if (name === "agent-studio") {
      const button = (name: string) => section.getByRole("button", { name, exact: true })
      const hunks = section.locator('[data-slot="diff-review-hunk"]')
      const decisions = () => hunks.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-decision")))
      assert.equal(await section.locator('[data-slot="message"][data-from="user"]').count(), 2)
      assert.equal(await section.getByRole("combobox", { name: "Execution scope" }).textContent(), "Local")
      assert.equal(await section.getByRole("combobox", { name: "Effort" }).textContent(), "High")
      assert.match(await section.getByRole("combobox", { name: "Model" }).innerText(), /gpt-6.2-sol/)
      const tab = (name: string) => section.getByRole("tab", { name, exact: true })
      const tabs = section.getByRole("tablist", { name: "Workbench tabs" })
      assert.deepEqual(await tabs.getByRole("tab").allTextContents(), ["Diff", "Preview", "Git", "Trace"])
      const rail = section.locator("[data-sd-agent-composer-rail]")
      const pickers = (selector: string) =>
        section
          .locator(selector)
          .getByRole("combobox")
          .evaluateAll((nodes) => nodes.map((node) => node.ariaLabel))
      assert.deepEqual(await pickers("[data-sd-composer-box]"), ["Model", "Effort", "Mode"])
      assert.deepEqual(await pickers("[data-sd-agent-composer-rail]"), ["Execution scope", "Permissions"])
      assert.equal(await rail.locator("[data-sd-agent-branch]").textContent(), "fix/search-spacing")
      assert.equal(await rail.getByRole("meter", { name: "Context" }).count(), 1)
      assert.equal(
        await section.locator('[data-slot="agent-studio-header"] [data-slot="context-usage-meter"]').count(),
        0,
      )
      const indicator = section.locator('[data-sd-conversation-content] > [data-slot="thinking-indicator"]:last-child')
      assert.equal(await indicator.getAttribute("data-variant"), "mutation")
      assert.equal(await indicator.getAttribute("data-phase"), "verifying")
      assert.equal(await indicator.locator("[data-sd-thinking-readable]").textContent(), "Verifying search edge cases")
      assert.equal(await indicator.locator("[data-sd-number-readable]").textContent(), "26s")
      assert.equal(await section.locator('[data-sd-agent-delegate] [data-slot="status-glyph"]').count(), 2)
      assert.equal(
        await section.locator("[data-sd-agent-sent]").textContent(),
        "Review · Check tabs as well as spaces.",
      )
      await button("Terminal").press("Space")
      await section.getByText(/8 tests passed/).waitFor()
      await tab("agent").click()
      await section.locator("pre").filter({ hasText: "wt/normalize" }).waitFor()
      await tab("dev").click()
      await section.locator("pre").filter({ hasText: "pnpm dev" }).waitFor()
      await button("Close terminal").press("Enter")
      await tab("Preview").click()
      await section.getByRole("radio", { name: "Mobile" }).click()
      await button("Pin Start subscription").click()
      await button("Send to agent").click()
      await button("Remove attachment: Pin · button · mobile").press("Enter")
      await tab("Git").click()
      await section.getByRole("listbox", { name: "Commits" }).waitFor()
      await tab("Trace").click()
      await section.getByRole("region", { name: "Parallel agent timeline" }).waitFor()
      await button("Approve run").press("Enter")
      await section.locator("[data-sd-agent-request]").getByText("1 kept", { exact: true }).waitFor()
      await section.locator("[data-block-inspector] h3").getByText("Apply search updates").waitFor()
      await tab("Diff").click()
      await hunks.last().waitFor()
      assert.deepEqual(await decisions(), ["pending", "pending", "kept"])
      await button("Keep: src/search.test.ts #2").press("Enter")
      assert.deepEqual(await decisions(), ["pending", "pending", "pending"])
      await button("Keep: src/search.ts #1").press("Space")
      await section.getByRole("radio", { name: "Last turn" }).click()
      assert.deepEqual(await decisions(), ["pending"])
      await section.locator("[data-sd-agent-toolbar]").getByText("1 pending").waitFor()
      assert.equal(await hunks.last().locator('[data-type="add"]').filter({ hasText: "expect(normalize" }).count(), 4)
      await button("Keep all").press("Enter")
      await section.getByRole("radio", { name: "All changes" }).click()
      assert.deepEqual(await decisions(), ["kept", "pending", "kept"])
      await button("Close workbench").press("Enter")
      await button("Deny: Apply search updates").press("Space")
      await section.getByText("1 kept · 1 discarded", { exact: true }).waitFor()
      await button("Update install guide").click()
      await section.getByRole("heading", { name: "Update install guide" }).waitFor()
      await button("Fix search spacing").click()
      assert.deepEqual(await decisions(), ["kept", "discarded", "kept"])
      await button("Commit").press("Enter")
      await section.locator("[data-sd-agent-toolbar]").getByText("Committed").waitFor()
      assert.equal(await indicator.count(), 0)
      assert.equal(
        await section.locator('[data-sd-agent-status] [data-slot="status-glyph"]').getAttribute("data-status"),
        "complete",
      )
      assert.deepEqual(await decisions(), ["discarded"])
      await button("Open PR").click()
      assert.ok(await button("PR #418").isDisabled())
      await button("Fleet").click()
      const lane = (column: string) => section.locator(`[data-slot="fleet-board-lane"][data-column="${column}"]`)
      await lane("queued").getByText("Check code samples").waitFor()
      await lane("running").getByText("Pin recent files").waitFor()
      await button("Approve Fix sidebar links").click()
      await lane("done").getByText("Fix sidebar links").waitFor()
      await button("Open thread for Fix sidebar links").click()
      assert.ok(await button("Commit").isEnabled())
      assert.deepEqual(await decisions(), ["kept"])
      await button("Fleet").click()
      await button("New task").press("Enter")
      const title = section.getByRole("textbox", { name: "Task title" })
      await title.fill("Check redirects")
      await title.press("Enter")
      await lane("queued").getByText("Check redirects").waitFor()
      await button("Toggle sidebar").click()
      const thread = button("Check redirects")
      assert.match((await thread.getAttribute("aria-description"))!, /Queued/)
      await button("Start Check redirects").press("Space")
      await lane("running").getByText("Check redirects").waitFor()
      assert.equal(await thread.getAttribute("data-status"), "running")
      await button("Review Check redirects").click()
      await lane("review").getByText("Check redirects").waitFor()
      assert.equal(await thread.getAttribute("data-status"), "waiting")
      await button("Approve Check redirects").click()
      await lane("done").getByText("Check redirects").waitFor()
      assert.equal(await thread.getAttribute("data-status"), "complete")
      await button("Open thread for Check redirects").click()
      await section.getByRole("heading", { name: "Check redirects" }).waitFor()
      await button("New thread").click()
      const hero = section.locator("[data-sd-agent-welcome]")
      await hero.getByRole("heading", { name: "What should we build?" }).waitFor()
      assert.deepEqual(await hero.getByRole("button").allTextContents(), [
        "Test search edge cases",
        "Audit checkout mobile",
        "Trace parity failures",
      ])
      assert.equal(await section.locator('[data-slot="context-usage-meter"]').count(), 0)
      assert.equal(await section.locator('[data-slot="thinking-indicator"]').count(), 0)
      await button("Audit checkout mobile").click()
      await section
        .locator('[data-slot="diff-review"]')
        .getByText(/min-height: 44px/)
        .waitFor()
      assert.equal(await rail.getByRole("meter", { name: "Context" }).count(), 1)
      await button("New thread").click()
      await button("Trace parity failures").press("Enter")
      await section.locator("[data-sd-agent-plan]").getByText("Compare DOM and agent snapshots").waitFor()
      await button("New thread").click()
      await button("Test search edge cases").click()
      await section
        .locator('[data-slot="diff-review"]')
        .getByText("src/search.test.ts", { exact: true })
        .first()
        .waitFor()
      assert.deepEqual(await decisions(), ["pending"])
      await button("Docs & MCP").click()
      await section.getByRole("heading", { name: "Trim tool descriptions" }).waitFor()
      await button("Labs").click()
      await section.getByRole("heading", { name: "Tune spring curves" }).waitFor()
      await button("Settings").click()
      await section.getByRole("switch", { name: "Double sidebar layout" }).press("Space")
      await section.getByRole("combobox", { name: "Space", exact: true }).waitFor()
      await button("Git").click()
      await section.getByRole("textbox", { name: "Default base branch" }).fill("dev")
      await button("Automations").click()
      await button("Run now: PR visual diff check").click()
      await section.getByText("Passed just now").waitFor()
      await button("Skills").click()
      const skill = section.getByRole("switch", { name: "sodium-cli" })
      await skill.press("Space")
      await button("Settings").click()
      await button("Skills settings").click()
      assert.ok(await skill.isChecked())
      await button("General").click()
      await section.getByRole("switch", { name: "Double sidebar layout" }).click()
      await section.locator("[data-sd-agent-rail]").waitFor()
    }
    if (name === "agent-composer") {
      await section.locator('[data-slot="status-indicator"][data-status="success"]').waitFor()
    }
    if (name === "workflow-editor") {
      await section.getByRole("button", { name: "Send back", exact: true }).click()
      await section.locator('[data-run="running"]').waitFor()
      await section.getByRole("button", { name: "Approve", exact: true }).click()
      await section.getByRole("status").getByText("Preview finished").waitFor()
    }
    if (name === "fleet-board") {
      const button = (name: string) => section.getByRole("button", { name, exact: true })
      const lane = (column: string) => section.locator(`[data-slot="fleet-board-lane"][data-column="${column}"]`)
      const cards = section.locator('[data-slot="fleet-board-card"]')
      assert.equal(await cards.count(), 4)
      const drafts = lane("running").locator('[data-id="drafts"]')
      assert.equal(
        await drafts.locator('[data-slot="fleet-board-thread"] code').textContent(),
        "studio/.worktrees/drafts",
      )
      await button('Move "Restore draft prompts" to Queued').press("Enter")
      await lane("queued").getByText("Restore draft prompts").waitFor()
      await section.getByRole("radio", { name: "All", exact: true }).press("Space")
      const search = section.getByRole("searchbox", { name: "Search tasks" })
      await search.fill("opus git")
      assert.equal(await cards.count(), 1)
      await button("Approve Index Git history").press("Enter")
      await lane("done").getByText("Index Git history").waitFor()
      assert.equal(await cards.locator('[data-slot="fleet-board-note"]').textContent(), "The index now tracks renames.")
      await button("Reopen Index Git history").press("Space")
      await lane("queued").getByText("Index Git history").waitFor()
      await search.fill("")
      await button("New task").click()
      await section.getByRole("textbox", { name: "Task title" }).fill("Add keyboard tests")
      await button("Create task").click()
      const task = lane("queued").getByText("Add keyboard tests")
      await task.dragTo(lane("running"))
      await lane("running").getByText("Add keyboard tests").waitFor()
      await button("Review Add keyboard tests").press("Enter")
      await lane("review").getByText("Add keyboard tests").waitFor()
      await button('Move "Add keyboard tests" to Done').press("Enter")
      await lane("done").getByText("Add keyboard tests").waitFor()
      assert.equal(await cards.count(), 8)
      assert.equal(await section.locator("[data-drop]").count(), 0)
    }
    if (name === "design-preview") {
      const preview = section.locator('[data-slot="design-preview"]')
      assert.equal(await preview.getAttribute("data-viewport"), "mobile")
      await preview.getByRole("button", { name: "Sent to agent" }).waitFor()
      assert.match(
        await section.locator("output").innerText(),
        /Sent button · mobile · (light|dark) — Increase the touch target to 44px\./,
      )
      const pin = preview.getByRole("button", { name: "Pin Start subscription" })
      const width = await pin.evaluate((element) => (element as HTMLElement).offsetWidth)
      assert.ok(width < 384)
      assert.equal(await preview.locator("[data-sd-preview-target] span").innerText(), `${width} × 40 px`)
      await preview.getByRole("button", { name: "Clear pin" }).press("Enter")
      assert.equal(await pin.getAttribute("aria-pressed"), "false")
      assert.equal(await section.locator("output").count(), 0)
      assert.ok(await pin.evaluate((element) => element === document.activeElement))
      await preview.getByRole("button", { name: "Pin Checkout" }).press("Space")
      assert.equal(await preview.locator("[data-sd-preview-target] code").innerText(), "#checkout h1")
      assert.equal(await preview.getByRole("textbox", { name: "Fix note" }).inputValue(), "")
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
    if (name === "git-history") {
      const selected = section.getByRole("option", { selected: true })
      assert.equal(await section.getByRole("option").count(), 5)
      assert.match(await selected.innerText(), /Merge theme studio/)
      await section
        .getByRole("group", { name: "Changes in theme/preview.ts" })
        .getByText("showContrast", { exact: false })
        .waitFor()
      await section.getByRole("button", { name: "Inspect parent 037466a" }).click()
      await section.locator('[role="option"][aria-selected="true"]:focus').waitFor()
      assert.equal(await section.getByRole("option").count(), 9)
      assert.match(await selected.innerText(), /Export presets/)
      await selected.press("ArrowDown")
      await section.getByRole("heading", { name: "Keep drafts between runs" }).waitFor()
      await section.getByRole("button", { name: "agent/run.ts" }).click()
      await section.getByRole("group", { name: "Changes in agent/run.ts" }).waitFor()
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
      await section.getByRole("radio", { name: "Waterfall" }).click()
      await section.getByRole("row", { selected: true }).getByText("Read source files").waitFor()
      await section.getByRole("radio", { name: "Lanes" }).click()
      assert.equal(await span.getAttribute("aria-pressed"), "true")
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
    case "slider": {
      await dragThumbPastBothEnds(page, "Volume")
      return true
    }
    case "elastic-slider": {
      await dragThumbPastBothEnds(page, "Export quality")
      await section.getByRole("button", { name: "Standard" }).click()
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
      await section.getByRole("button", { name: "Dismiss: Build failed" }).click()
      assert.equal(await section.locator('[data-slot="collapsible-stack-item"]').count(), 3)
      await section.getByRole("button", { name: "Clear all" }).click()
      await section.getByText("All caught up").waitFor()
      await section.getByRole("button", { name: "Undo" }).click()
      assert.equal(await section.locator('[data-slot="collapsible-stack-item"]').count(), 3)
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
      await section.getByRole("button", { name: "Retry launch-film.mp4" }).click()
      await section.getByRole("button", { name: "Cancel launch-film.mp4" }).click()
      await section.getByText("Canceled", { exact: false }).first().waitFor()
      await section.getByRole("button", { name: "Remove launch-film.mp4" }).click()
      await section.getByText("2 of 2 uploaded").waitFor()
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
      const send = section.getByRole("button", { name: "Send message" })
      assert.ok(await send.isDisabled())
      assert.equal(await send.evaluate((node) => getComputedStyle(node).opacity), "1")
      await field.fill("Add a test for the idle timeout")
      assert.ok(await send.isEnabled())
      assert.equal(
        await section.locator("[data-sd-composer-box]").evaluate((node) => getComputedStyle(node).outlineStyle),
        "none",
      )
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
    const announcement =
      name === "toast"
        ? "Deployed Apollo. Live at apollo.sodium.dev"
        : name === "toast/undo"
          ? "Color studies archived"
          : /\S/
    await page
      .locator('[data-ui-sdk-announcer][aria-live="polite"]')
      .filter({ hasText: announcement })
      .waitFor({ state: "attached" })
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
  const desktop =
    name === "execution-inspector/parallel-agents" ? { width: 1280, height: 800 } : { width: 1920, height: 1080 }
  const wide = name === "agent-studio" || name.startsWith("execution-inspector")
  const context = await browser.newContext({
    viewport: wide ? desktop : { width: 900, height: 700 },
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
  if (wide)
    await page.locator("[data-example]").evaluate((node) => {
      node.style.width = "100%"
    })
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

test.beforeAll(() => {
  if (!existsSync(parityDist)) throw new Error("Build the parity apps first: pnpm --dir sodium parity:build")
})

async function compare(browser: Browser, name: string, info: TestInfo) {
  const [solid, react] =
    name === "copy-button"
      ? [await run(browser, "solid", name), await run(browser, "react", name)]
      : await Promise.all([run(browser, "solid", name), run(browser, "react", name)])
  const problems: string[] = []
  for (const state of ["closed", "opened"] as const) {
    const s = solid[state]
    const r = react[state]
    if (!s && !r) continue
    if (!s || !r) {
      problems.push(`${state}: only ${s ? "Solid" : "React"} opened`)
      continue
    }
    const errors = [...s.errors.map((e) => `solid: ${e}`), ...r.errors.map((e) => `react: ${e}`)]
    if (s.dom !== r.dom) problems.push(`${state} DOM differs:\n${firstDiff(s.dom, r.dom)}`)
    if (s.agent !== r.agent) problems.push(`${state} agent snapshot differs:\n${firstDiff(s.agent, r.agent)}`)
    if (errors.length) problems.push(`${state} errors:\n${errors.map((e) => `    ${e}`).join("\n")}`)
    if (s.dom !== r.dom || s.agent !== r.agent) {
      await info.attach(`${state}-solid.txt`, { body: s.dom + "\n\n" + s.agent, contentType: "text/plain" })
      await info.attach(`${state}-react.txt`, { body: r.dom + "\n\n" + r.agent, contentType: "text/plain" })
    }
  }
  assert.deepEqual(problems, [], problems.join("\n\n"))
}

for (const name of parityNames)
  test.describe(name.split("/")[0], () => {
    test(name, ({ browser }, info) => compare(browser, name, info))
  })
