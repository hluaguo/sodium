/** Assert that changing the code framework never replaces or resets live previews. */
import assert from "node:assert/strict"
import { mkdir } from "node:fs/promises"
import { availableParallelism } from "node:os"
import type { AddressInfo } from "node:net"
import { chromium, type Page } from "playwright-core"
import { preview } from "vite"
import { components, freeBlocks, FRAMEWORK_INFO, type Framework } from "../../sodium/registry/registry.ts"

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
    // The fit observer updates the canvas on a later frame. Wait for the requested
    // viewport and mobile canvas before sampling geometry, even under renderer load.
    await page
      .waitForFunction(
        (width) => {
          const frame = document.querySelector<HTMLElement>(".stage-demo")!
          const canvas = frame.querySelector<HTMLElement>(".fit-preview-content")!
          return (
            innerWidth === width &&
            document.fonts.status === "loaded" &&
            (width >= 680 || canvas.offsetWidth === frame.clientWidth - 8)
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
      // Only the explicit mobile fallback may exceed the visible stage, and
      // its content must remain reachable via the local horizontal scroller.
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
        page: document.documentElement.scrollWidth,
        viewport: innerWidth,
      }
    })
    assert.ok(dimensions.fits, `${name}: stage overflows at ${width}px: ${JSON.stringify(dimensions)}`)
    if (width < 680) {
      assert.ok(dimensions.scale >= 0.8, `${name}: mobile controls shrink below the readable scale floor`)
      assert.equal(dimensions.layoutWidth, dimensions.stageWidth - 8, `${name}: mobile canvas must reflow`)
    }
    assert.ok(dimensions.page <= dimensions.viewport, `${name}: page overflows at ${width}px`)
    await stage(page).screenshot({
      path: screenshotPath(name, width, theme),
      animations: "disabled",
      style: ".topbar { position: static !important; }",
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
  // Leave the demo and let hover-opened panels close before later checks read its resting state.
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
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) errors.push(message.text())
  })
  await page.addInitScript(() => localStorage.setItem("sodium:framework", "react"))

  return { page, errors }
}

const usesClipboard = (name: string) => name === "copy-button" || name === "code-block"

async function checkPreviews(items: typeof components) {
  if (!items.length) return
  const { page, errors } = await openPage()
  for (let item; (item = items.shift());) {
    if (usesClipboard(item.name)) await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
    await page.goto(`${base}/${item.block ? "blocks" : "components"}/${item.name}`, { waitUntil: "domcontentloaded" })
    const demoPart = stage(page).locator("[data-slot]").first()
    await demoPart.waitFor({ state: "attached" })
    assert.equal(await page.locator(".preview-example").count(), 0, "Do not duplicate the live playground")
    const demoNode = await demoPart.elementHandle()
    const { exposedChrome, hasVisibleDemo } = await page.evaluate(() => {
      const demo = document.querySelector(".stage-demo")!
      const snapshot = window.sodiumAgent!.snapshot()
      return {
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
          // A line said while connecting is buffered, then answered once the call connects.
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
    // Wave 2's higher-level interactions must change the actual live component,
    // not just return an apparently successful bridge response.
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

  // Both framework-specific prompts are still available from the same install area.
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  for (const fw of ["solid", "react"] as const) {
    await choose(page, fw)
    await page.getByRole("button", { name: "Copy prompt", exact: true }).click()
    assert.ok((await page.evaluate(() => navigator.clipboard.readText())).includes(`/r/${fw}/input.json`))
    await page.getByRole("button", { name: "Copy prompt", exact: true }).waitFor()
  }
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

async function checkCatalogs(page: Page) {
  // Templates have their own section at /templates.
  const blocks = freeBlocks.filter((item) => item.layer !== "template")
  await page.goto(`${base}/?intro=0`)
  const galleryPart = page.locator(".home-showcase .workbench-preview [data-slot]").first()
  await galleryPart.waitFor({ state: "attached" })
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
  assert.equal(await exhibits.count(), blocks.length)
  await page.getByRole("button", { name: "Index", exact: true }).click()
  await page.locator(".block-index-card").first().waitFor()
  assert.equal(await page.locator(".block-index-card").count(), blocks.length)
  await page.getByRole("searchbox", { name: "Filter blocks" }).fill("research workbench")
  assert.equal(await page.locator(".block-index-card").count(), 1)
  assert.equal(await page.locator(".block-index-card").getAttribute("href"), "/blocks/research-workbench")
  await page.getByRole("searchbox", { name: "Filter blocks" }).fill("")
  await page.getByRole("button", { name: "Live", exact: true }).click()
  await firstExhibitPreview.waitFor()
  assert.equal(await exhibits.count(), blocks.length)
  for (const group of new Set(blocks.map((item) => item.block!.group))) {
    await page.getByRole("button", { name: new RegExp("^" + group) }).click()
    assert.equal(
      await page.locator(".block-showcase-item").count(),
      blocks.filter((item) => item.block!.group === group).length,
    )
  }
  await page.setViewportSize({ width: 320, height: 720 })
  await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth)

  const primitiveCount = components.filter((item) => !item.block).length
  const buttonCard = page.locator('.cat-card[data-card="button"]')
  const liveButton = buttonCard.locator('[data-slot="button"]').first()
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 720 })
    await page.goto(`${base}/components`)
    await buttonCard.scrollIntoViewIfNeeded()
    await liveButton.waitFor()
    assert.equal(await page.locator(".cat-card").count(), primitiveCount)
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `Live catalog overflows at ${width}px`,
    )
  }
  await page.getByRole("button", { name: "Index", exact: true }).click()
  await page.locator(".catalog-index-row").first().waitFor()
  assert.equal(await page.locator(".catalog-index-row").count(), primitiveCount)
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "Index catalog overflows at 320px",
  )
  await page
    .getByRole("group", { name: "Filter by family" })
    .getByRole("button", { name: "Buttons & actions", exact: true })
    .click()
  assert.ok(await page.locator('[data-index-component="button"]').isVisible())
  assert.equal(await page.locator('[data-index-component="input"]').count(), 0)
  await page.getByRole("button", { name: "Live", exact: true }).click()
  await liveButton.waitFor()
  assert.equal(await page.locator('[data-card="input"]').count(), 0)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
}

async function checkHoverCard(page: Page) {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto(`${base}/components/hover-card#variant-time-zones`)
  const timeTrigger = page.getByRole("button", { name: "Review at 18:00 UTC" })
  await timeTrigger.scrollIntoViewIfNeeded()
  const restingWidth = (await timeTrigger.boundingBox())!.width
  await timeTrigger.hover()
  await page.getByText("Tue 19 Jan, 03:00").waitFor()
  // The floating content is outside the fitted canvas even when it is a DOM sibling.
  await timeTrigger.evaluate(
    () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  )
  assert.equal((await timeTrigger.boundingBox())!.width, restingWidth)
}

async function checkSharedPages(clipboardItems: typeof components) {
  // The system clipboard is shared across Chromium contexts, including checkInput's copy prompts.
  await checkPreviews(clipboardItems)
  const { page, errors } = await openPage()
  if (includes("input")) await checkInput(page)
  if (includes("select")) await checkSelect(page)
  if (shared) await checkCatalogs(page)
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
