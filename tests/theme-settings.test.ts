import assert from "node:assert/strict"
import { test } from "node:test"
import { SODIUM_TOKENS } from "../sodium/registry/tokens.ts"
import { themePrompt, themeTailwind } from "../site/lib/foundations.ts"
import {
  defaultTheme,
  readAppearance,
  themeCss,
  themePresets,
  themeUrl,
  themeVars,
} from "../site/lib/theme-settings.ts"

const base = "https://sodium-ui.dev/docs/theming"
const read = (url: string) => readAppearance(new URL(url).searchParams) ?? defaultTheme

test("theme links round-trip presets and only include overrides relative to the preset", () => {
  assert.equal(themeUrl(defaultTheme, base), base)
  for (const { settings } of themePresets) {
    const url = themeUrl(settings, base)
    assert.deepEqual(read(url), settings)
    assert.equal(new URL(url).searchParams.size, settings.preset ? 1 : 0)
    const edited = { ...settings, radius: 24, light: 27.3 }
    assert.deepEqual(read(themeUrl(edited, base)), edited)
  }
  const url = base + "?preset=compact-ops&height=36"
  assert.equal(themeUrl(read(url), base), url)
  assert.equal(themeUrl(defaultTheme, url + "&ref=docs#theme-css"), base + "?ref=docs#theme-css")
})

test("legacy links still work and invalid values leave the selected defaults intact", () => {
  assert.deepEqual(read(base + "?radius=0&height=52&padding=20&light=20.1&dark=73"), {
    radius: 0,
    height: 52,
    padding: 20,
    light: 20.1,
    dark: 73,
  })
  assert.equal(readAppearance(new URLSearchParams("preset=unknown&height=22&light=20.01&dark=98")), undefined)
  assert.deepEqual(read(base + "?preset=soft-pill&height=42&radius=-4&padding=40"), read(base + "?preset=soft-pill"))
})

test("the CSS, Tailwind theme and agent prompt share the live tokens", () => {
  for (const { name, settings } of themePresets) {
    const css = themeCss(settings)
    const tailwind = themeTailwind(settings)
    const prompt = themePrompt(settings)
    assert.ok(tailwind.startsWith("@theme inline {"))
    assert.ok(tailwind.endsWith(css))
    assert.ok(prompt.includes(name) && prompt.endsWith(css))
    for (const [key, value] of Object.entries(themeVars(settings))) {
      const token = SODIUM_TOKENS.find((token) => token.cssVar === key)
      assert.ok(token, key)
      assert.ok(css.includes(`${key}: ${value};`))
      assert.ok(tailwind.includes(`${token.themeVar}: var(${key});`))
    }
  }
})
