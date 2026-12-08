/** Assert that changing the code framework never replaces or resets live previews. */
import assert from "node:assert/strict"
import { mkdir } from "node:fs/promises"
import type { AddressInfo } from "node:net"
import { chromium, type Page } from "playwright-core"
import { preview } from "vite"
import { components, freeBlocks, FRAMEWORK_INFO, type Framework } from "../../registry/registry.ts"

const server = await preview({ preview: { host: "127.0.0.1", port: 0 }, logLevel: "error" })
const base = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium", headless: true })

const stage = (page: Page) => page.locator(".stage-demo")
const example = (page: Page) => page.locator(".preview-example")
const panelRun = (page: Page) => page.getByRole("button", { name: "Run as agent" })
const kineticTypography = new Set(["rolling-text", "text-scramble", "text-morph"])

async function checkBlockLayout(page: Page, name: string) {
  const out = "tests/results/free-blocks"
  await mkdir(out, { recursive: true })
  const layouts = [[1280, "light"], [390, "dark"], [320, "light"], [1280, "dark"]] as const
  const typographyLayouts = [...layouts, [390, "light"], [320, "dark"]] as const
  for (const [width, theme] of kineticTypography.has(name) ? typographyLayouts : layouts) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(theme => { document.documentElement.dataset.theme = theme }, theme)
    await page.waitForFunction(() => document.fonts.status === "loaded")
    const dimensions = await stage(page).evaluate(el => ({
      stage: el.clientWidth, content: el.scrollWidth, page: document.documentElement.scrollWidth, viewport: innerWidth,
    }))
    assert.ok(dimensions.content <= dimensions.stage + 1, `${name}: stage overflows at ${width}px: ${JSON.stringify(dimensions)}`)
    assert.ok(dimensions.page <= dimensions.viewport, `${name}: page overflows at ${width}px`)
    await stage(page).screenshot({ path: `${out}/${name}-${width}-${theme}.png`, animations: "disabled", style: ".topbar { position: static !important; }" })
  }
  await page.evaluate(() => { document.documentElement.dataset.theme = "light" })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  const enabled = stage(page).locator('button:not([disabled]):not([aria-disabled="true"])')
  const controls = kineticTypography.has(name) ? await enabled.all() : (await enabled.count() ? [enabled.first()] : [])
  for (const control of controls) {
    await control.scrollIntoViewIfNeeded()
    const before = await control.boundingBox()
    await control.hover()
    const frames = await control.evaluate(async el => {
      const rects: { x: number; y: number; width: number; height: number }[] = []
      for (let i = 0; i < 8; i++) {
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
        const r = el.getBoundingClientRect()
        rects.push({ x: r.x, y: r.y, width: r.width, height: r.height })
      }
      return rects
    })
    if (before) for (const frame of frames) {
      assert.ok(Math.abs(frame.x - before.x) < 1 && Math.abs(frame.y - before.y) < 1 &&
        Math.abs(frame.width - before.width) < 1 && Math.abs(frame.height - before.height) < 1,
        `${name}: hovering moved or resized the hit target`)
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.evaluate(() => window.scrollTo(0, 0))
}

async function choose(page: Page, framework: Framework, name: string) {
  await page.locator(".playground-code").getByRole("button", { name: FRAMEWORK_INFO[framework].label, exact: true }).click()
  await page.waitForFunction(([fw, component]) => document.querySelector('.playground-code a[href$=".md"]')?.getAttribute("href") === `/r/${fw}/${component}.md`, [framework, name])
  assert.equal(await page.locator('.playground-code a[href$=".json"]').getAttribute("href"), `/r/${framework}/${name}.json`)
  assert.ok((await page.locator(".prompt-block pre").innerText()).includes(`/r/${framework}/${name}.json`))
}

try {
  const page = await browser.newPage({ reducedMotion: "reduce" })
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) errors.push(message.text())
  })
  await page.addInitScript(() => localStorage.setItem("sodium:framework", "react"))

  for (const item of components) {
    if (item.name === "copy-button") await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
    await page.goto(`${base}/${item.block ? "blocks" : "components"}/${item.name}`, { waitUntil: "domcontentloaded" })
    const demoPart = stage(page).locator("[data-slot]").first()
    const examplePart = example(page).locator("[data-slot]").first()
    await demoPart.waitFor({ state: "attached" })
    await examplePart.waitFor({ state: "attached" })
    const demoNode = await demoPart.elementHandle()
    const exampleNode = await examplePart.elementHandle()
    const snapshot = await page.evaluate(() => window.sodiumAgent!.snapshot().filter((entry) => !entry.offPage && !["more", "closed"].includes(entry.component)))
    await page.waitForFunction((count) => document.querySelectorAll(".agent-list .agent-ref").length === count, snapshot.length)
    if (item.agent?.actions.length || item.agent?.reads.length) assert.ok(snapshot.length, `${item.name}: no agent-visible demo`)
    for (const framework of ["solid", "react"] as const) {
      await choose(page, framework, item.name)
      assert.ok(await demoPart.evaluate((node, previous) => node === previous, demoNode), `${item.name}: playground remounted`)
      assert.ok(await examplePart.evaluate((node, previous) => node === previous, exampleNode), `${item.name}: example remounted`)
    }
    if (item.name === "brand-kit") {
      assert.equal(await stage(page).locator("[data-sd-brand-mark-art] svg").count(), 4, "Playground must retain every mark")
      assert.equal(await example(page).locator("[data-sd-brand-mark-art] svg").count(), 4, "Example must independently render every mark")
    }
    if (item.block) await checkBlockLayout(page, item.name)
    const steps = JSON.parse(await page.locator("#agent-steps").inputValue())
    if (steps.length) {
      const before = item.block ? await stage(page).innerText() : undefined
      const beforeState = item.block ? await page.evaluate(() => JSON.stringify(window.sodiumAgent!.snapshot().filter(e => !e.offPage).map(({ref: _ref, ...entry}) => entry))) : undefined
      const beforeMarkup = item.category === "Motion" ? await stage(page).innerHTML() : undefined
      const result = await page.evaluate((steps) => window.sodiumAgent!.act({ steps }), steps)
      assert.ok(result.ok, `${item.name}: ${result.error?.message}`)
      if (item.block) {
        const afterState = await page.evaluate(() => JSON.stringify(window.sodiumAgent!.snapshot().filter(e => !e.offPage).map(({ref: _ref, ...entry}) => entry)))
        assert.ok(await stage(page).innerText() !== before || afterState !== beforeState ||
          (item.category === "Motion" && await stage(page).innerHTML() !== beforeMarkup),
          `${item.name}: agent steps should visibly change the demo`)
        await page.getByRole("button", { name: "Reset demo", exact: true }).click()
        await page.waitForFunction(text => document.querySelector<HTMLElement>(".stage-demo")?.innerText === text, before)
      }
    }
    // Wave 2's higher-level interactions must change the actual live component,
    // not just return an apparently successful bridge response.
    if (item.name === "copy-button") {
      await stage(page).getByText("Command copied").waitFor()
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
    if (item.name === "slide-to-confirm") {
      assert.equal(await stage(page).locator('[data-slot="slide-to-confirm"]').getAttribute("data-state"), "confirmed")
      assert.ok(await stage(page).getByText("Release published").isVisible())
    }
    if (item.name === "reorder-list") {
      assert.deepEqual(await stage(page).locator('[data-slot="reorder-list-item"]').evaluateAll(rows => rows.map(row => row.getAttribute("data-id"))), ["test", "review", "notes", "publish"])
      assert.equal(await stage(page).getByRole("checkbox", { name: "Run tests" }).getAttribute("aria-checked"), "true")
    }
    if (item.name === "progress-ring") {
      assert.equal(await stage(page).getByRole("progressbar", { name: "Release progress" }).getAttribute("aria-valuenow"), "50")
      assert.equal(await stage(page).getByRole("progressbar", { name: "Connecting" }).getAttribute("aria-valuenow"), null)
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
      const result = await page.evaluate(() => window.sodiumAgent!.act({ steps: [{ ref: "Hold to archive", action: "press" }] }))
      assert.equal(result.ok, false, "Agents must not bypass a physical confirmation")
      assert.match(result.error?.message ?? "", /Needs a person/)
      assert.equal(await stage(page).locator('[data-slot="hold-to-confirm"]').getAttribute("data-state"), "idle")
    }
    if (item.name === "animated-number") {
      const value = await page.evaluate(() => window.sodiumAgent!.snapshot().find(entry => entry.label === "Processed tokens")?.value)
      assert.equal(value, 1385)
    }
    if (item.name === "inline-editable-text") {
      assert.equal(await stage(page).getByRole("textbox", { name: "Project title" }).inputValue(), "Launch notes")
      assert.ok(await stage(page).getByText("Saved: Launch notes").isVisible())
    }
    if (item.name === "multi-select-tags") {
      assert.deepEqual(await stage(page).locator("[data-sd-tag]").allTextContents(), ["Design", "Frontend"])
    }
    if (item.name === "upload-progress-card") {
      assert.equal(await stage(page).locator('[data-slot="upload-progress-card"]').getAttribute("data-status"), "uploading")
      assert.ok(await stage(page).getByRole("button", { name: "Cancel upload" }).isVisible())
    }
    await demoNode.dispose()
    await exampleNode.dispose()
    assert.deepEqual(errors, [])
    console.log(`✓ ${item.name}: one live demo, both code frameworks, agent steps`)
  }

  await page.goto(`${base}/components/input`)
  const input = stage(page).locator('[data-slot="input"]')
  const exampleInput = example(page).getByRole("searchbox", { name: "Search projects" })
  await input.fill("Retained value")
  await exampleInput.fill("Retained example")
  await page.locator(".inspector").getByRole("textbox", { name: "placeholder" }).fill("Custom placeholder")
  const ref = await page.evaluate(() => window.sodiumAgent!.snapshot().find((entry) => entry.label === "Project name")?.ref)
  await choose(page, "solid", "input")
  assert.equal(await input.inputValue(), "Retained value")
  assert.equal(await exampleInput.inputValue(), "Retained example")
  assert.equal(await input.getAttribute("placeholder"), "Custom placeholder")
  assert.ok((await page.locator("#example .code-body").innerText()).includes("createSignal"))
  await choose(page, "react", "input")
  assert.ok((await page.locator("#example .code-body").innerText()).includes("useState"))
  assert.equal(await page.evaluate(() => window.sodiumAgent!.snapshot().find((entry) => entry.label === "Project name")?.ref), ref)

  // An in-progress agent task continues on the exact same preview when the code changes.
  await page.locator(".agent-panel-toggle").click()
  await page.locator("#agent-steps").fill(JSON.stringify([
    { ref: "Project name", action: "setValue", args: ["First"] },
    { ref: "Project name", action: "setValue", args: ["Second"] },
  ]))
  await panelRun(page).click()
  await choose(page, "solid", "input")
  await page.locator(".agent-status.ok").waitFor()
  assert.equal(await input.inputValue(), "Second")
  await choose(page, "react", "input")
  assert.equal(await input.inputValue(), "Second")
  assert.equal(await exampleInput.inputValue(), "Retained example")
  assert.ok(await page.locator(".agent-status.ok").count())

  await page.goto(`${base}/components/select`)
  const previewNode = await stage(page).locator('[data-slot="select-trigger"]').elementHandle()
  assert.ok(previewNode)
  const codeToggle = page.locator(".playground-code").getByRole("button", { name: "Code", exact: true })
  const code = page.locator(".playground-snippet")
  assert.equal(await codeToggle.getAttribute("aria-expanded"), "false")
  assert.equal(await code.isVisible(), false)
  await choose(page, "solid", "select")
  assert.equal(await code.isVisible(), false, "Changing framework must not expand the code")
  await codeToggle.click()
  await code.waitFor({ state: "visible" })
  assert.ok((await code.innerText()).includes("<For each={regions}>"))
  await choose(page, "react", "select")
  assert.ok((await code.innerText()).includes("regions.map("))
  assert.equal(await codeToggle.getAttribute("aria-expanded"), "true")
  await codeToggle.click()
  await code.waitFor({ state: "hidden" })
  assert.ok(await page.getByRole("button", { name: "Copy code", exact: true }).isVisible())
  assert.ok(await page.getByRole("button", { name: "Copy prompt", exact: true }).isVisible())
  assert.ok(await stage(page).isVisible())
  assert.ok(await stage(page).locator('[data-slot="select-trigger"]').evaluate((node, previous) => node === previous, previewNode))
  await previewNode.dispose()

  await page.goto(`${base}/?intro=0`)
  const galleryPart = page.locator(".gallery [data-slot]").first()
  await galleryPart.waitFor({ state: "attached" })
  const galleryNode = await galleryPart.elementHandle()
  await page.getByRole("button", { name: "Search Sodium" }).click()
  await page.getByRole("option", { name: /Switch code examples to Solid/ }).click()
  assert.ok(await galleryPart.evaluate((node, previous) => node === previous, galleryNode))
  await galleryNode.dispose()

  await page.goto(`${base}/blocks`)
  await page.locator(".block-showcase-item").first().waitFor()
  assert.equal(await page.locator(".block-showcase-item").count(), freeBlocks.length)
  await page.getByRole("button", { name: "Index", exact: true }).click()
  assert.equal(await page.locator(".block-index-card").count(), freeBlocks.length)
  await page.getByRole("searchbox", { name: "Search blocks" }).fill("research workbench")
  assert.equal(await page.locator(".block-index-card").count(), 1)
  await page.getByRole("searchbox", { name: "Search blocks" }).fill("")
  await page.getByRole("button", { name: "Live", exact: true }).click()
  assert.equal(await page.locator(".block-showcase-item").count(), freeBlocks.length)
  for (const group of new Set(freeBlocks.map(item => item.block!.group))) {
    await page.getByRole("button", { name: new RegExp("^" + group) }).click()
    assert.equal(await page.locator(".block-showcase-item").count(), freeBlocks.filter(item => item.block!.group === group).length)
  }
  await page.setViewportSize({ width: 320, height: 720 })
  await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth)
  assert.deepEqual(errors, [])
  await page.close()
  console.log(`All ${components.length} live previews remained stable; code, prompts and links changed independently.`)
} finally {
  await browser.close()
  await new Promise<void>((resolve) => server.httpServer.close(() => resolve()))
}
