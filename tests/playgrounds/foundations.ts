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
  assert.ok((await guide.locator("pre").innerText()).includes("var(--sd-duration-scene) var(--sd-spring-soft)"))
  console.log("✓ Foundations guides, static answers, Markdown, token copy, theme export and reduced motion")
}
