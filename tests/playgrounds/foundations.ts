import assert from "node:assert/strict"
import type { Page } from "playwright-core"
import { GUIDE_META } from "../../site/lib/guide-list.ts"
import { absoluteUrl, pageMeta } from "../../site/lib/seo.ts"
import { SODIUM_TOKENS } from "../../sodium/registry/tokens.ts"

export async function checkFoundations(page: Page, base: string) {
  const index = await (await page.request.get(base + "/llms.txt")).text()
  const sitemap = await (await page.request.get(base + "/sitemap.xml")).text()
  for (const guide of GUIDE_META) {
    const html = await (await page.request.get(base + guide.href)).text()
    assert.ok(html.includes(`<link rel="canonical" href="${absoluteUrl(guide.href)}"`))
    assert.ok(sitemap.includes(`<loc>${absoluteUrl(guide.href)}</loc>`))
    for (const [path] of guide.related) {
      const { pathname, hash } = new URL(path, base)
      assert.ok(pageMeta(pathname), path)
      if (hash) {
        const target = await (await page.request.get(base + pathname)).text()
        assert.ok(target.includes(`id="${decodeURIComponent(hash.slice(1))}"`), path)
      }
    }
    for (const answer of guide.answers)
      assert.ok(html.includes(`<h3 id="${answer.id}">${answer.question}</h3>`), guide.href)
    if (guide.group !== "Foundations") continue
    assert.ok(index.includes(guide.markdown))
    const markdown = await (await page.request.get(base + guide.markdown)).text()
    assert.ok(markdown.includes(guide.description))
    assert.ok(html.includes(`type="text/markdown" href="${guide.markdown}"`))
    if (guide.href === "/docs/design-tokens") {
      for (const token of SODIUM_TOKENS) {
        assert.ok(html.includes(`<td>${token.cssVar}</td>`))
        assert.ok(markdown.includes(`| ${token.cssVar} | ${token.utility} |`))
      }
    }
  }

  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(base + "/docs/design-tokens")
  const guide = page.locator("article.foundations")
  const button = (name: string) => guide.getByRole("button", { name, exact: true })
  const next = async (path: string) => {
    await page.locator('.guide-pagination [rel="next"]').click()
    await page.waitForURL(base + path)
    await guide.getByRole("heading", { name: pageMeta(path)!.guide!.title, level: 1 }).waitFor()
    const schema = await page.locator('script[type="application/ld+json"]').textContent()
    assert.ok(schema?.includes(absoluteUrl(path) + "#" + pageMeta(path)!.guide!.answers[0].id), path)
    assert.ok(await guide.evaluate((el) => el.scrollWidth <= el.clientWidth))
  }
  await button("Copy var(--sd-bg)").click()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "var(--sd-bg)")
  await button("Tailwind").click()
  await button("Copy bg-sd-bg").click()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "bg-sd-bg")
  await button("Dark").click()
  assert.ok((await button("Copy bg-sd-bg").innerText()).includes("oklch(0.145 0 0)"))
  await next("/docs/theming")
  const radius = guide.getByRole("slider", { name: "Corner radius" })
  await radius.press("End")
  const input = guide.getByRole("textbox", { name: "Project name" })
  assert.equal(await input.evaluate((el) => getComputedStyle(el).borderRadius), "24px")
  assert.ok((await guide.locator("pre").first().innerText()).includes("--sd-radius: 1.5rem;"))
  await button("Reset theme").click()
  assert.equal(await input.evaluate((el) => getComputedStyle(el).borderRadius), "12px")
  const padding = guide.getByRole("slider", { name: "Block padding" })
  const sliderTop = () => padding.evaluate((el) => Math.round(el.getBoundingClientRect().top + scrollY))
  await padding.press("Home")
  const top = await sliderTop()
  await padding.press("End")
  assert.equal(await sliderTop(), top, "Changing the preview size must keep the slider in place")
  await button("Sodium").press("ArrowRight")
  assert.equal(await button("Glyph Studio").getAttribute("aria-pressed"), "true")
  assert.match(await input.evaluate((el) => getComputedStyle(el).fontFamily), /Geist Mono/)
  await input.fill("Example project")
  await guide.getByRole("switch", { name: "Sync project" }).click()
  await button("Save changes").click()
  await guide.getByText("Local only", { exact: true }).waitFor()
  await radius.press("End")
  await button("Copy theme link").click()
  const shared = await page.evaluate(() => navigator.clipboard.readText())
  assert.equal(shared, base + "/docs/theming?preset=glyph-studio&radius=24")
  assert.equal(page.url(), shared)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(shared)
  const thumb = guide.locator('[data-slot="switch-thumb"]')
  const thumbColor = () => thumb.evaluate((el) => getComputedStyle(el).backgroundColor)
  await button("Light").click()
  const lightThumb = await thumbColor()
  await button("Dark").click()
  assert.notEqual(await thumbColor(), lightThumb, "The switch thumb follows the preview color scheme")
  assert.equal(await input.evaluate((el) => getComputedStyle(el).colorScheme), "dark")
  assert.equal(await input.evaluate((el) => getComputedStyle(el).borderRadius), "24px")
  assert.notEqual(await input.inputValue(), "Example project")
  const panel = guide.getByRole("tabpanel")
  const css = await panel.locator("pre").innerText()
  assert.ok(css.includes("--sd-radius: 1.5rem;"))
  for (const [name, marker] of [
    ["Tailwind v4", "--radius-sd: var(--sd-radius);"],
    ["Agent Prompt", "Glyph Studio"],
  ]) {
    await guide.getByRole("tab", { name }).click()
    await panel.getByRole("button", { name: "Copy", exact: true }).click()
    const copied = await page.evaluate(() => navigator.clipboard.readText())
    assert.ok(copied.includes(marker) && copied.endsWith(css))
  }
  await button("Reset theme").click()
  assert.equal(page.url(), base + "/docs/theming")
  assert.ok(await guide.evaluate((el) => el.scrollWidth <= el.clientWidth))
  await page.setViewportSize({ width: 390, height: 844 })
  await next("/docs/motion")
  await button("spring-soft").click()
  const animations = () =>
    guide.locator(".motion-marker").evaluateAll((nodes) => nodes.map((el) => getComputedStyle(el).animationName))
  assert.deepEqual(await animations(), ["sd-fade-in", "sd-fade-in"])
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await guide.getByRole("combobox", { name: "Duration" }).selectOption("--sd-duration-scene")
  await button("Slow ¼×").click()
  await button("Replay").click()
  assert.deepEqual(await animations(), ["foundation-run", "sd-fade-in"])
  const track = guide.locator(".motion-marker").first()
  const timing = await track.evaluate((el) => {
    const animation = el.getAnimations()[0]
    animation.pause()
    const duration = Number(animation.effect!.getTiming().duration)
    animation.currentTime = duration / 2
    return { duration, offset: new DOMMatrix(getComputedStyle(el).transform).m41 }
  })
  assert.equal(
    timing.duration,
    4 * parseFloat(SODIUM_TOKENS.find((token) => token.cssVar === "--sd-duration-scene")!.mobile!),
  )
  assert.ok(timing.offset < 0)
  const marks = await guide
    .locator(".motion-exposure > i")
    .evaluateAll((els) => els.map((el) => parseFloat((el as HTMLElement).style.left)))
  assert.ok(
    marks.length > 20 && marks[1]! - marks[0]! > 2 * Math.abs(marks.at(-1)! - marks.at(-2)!),
    "A spring should slow down as it settles",
  )
  assert.ok((await guide.locator("pre").first().innerText()).includes("var(--sd-duration-scene) var(--sd-spring-soft)"))
}
