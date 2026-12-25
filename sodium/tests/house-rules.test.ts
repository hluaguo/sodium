import { readFileSync } from "node:fs"
import assert from "node:assert/strict"
import { test } from "node:test"
import {
  checkBlockMotion,
  checkBoundaries,
  checkDemo,
  checkFontSheets,
  checkComments,
  checkMarkdown,
  checkMotionCss,
  checkTimers,
  checkTokenTimes,
  lowerBudget,
  modernWebViolations,
  repoRoot,
  run,
} from "../scripts/house-rules.ts"

const rules = (violations: { rule: string }[]) => violations.map((violation) => violation.rule)

test("the repository passes its own house rules", () => {
  assert.deepEqual(run("sodium"), [])
})

test("framework wrappers stay in their own framework", () => {
  const solid = "sodium/registry/solid/ui/x.tsx"
  assert.equal(checkBoundaries({ file: solid, text: 'import { useState } from "react"' }).length, 1)
  assert.equal(checkBoundaries({ file: solid, text: 'import { Button } from "../../react/ui/button"' }).length, 1)
  assert.equal(checkBoundaries({ file: solid, text: 'import { Button } from "@/components/ui/button"' }).length, 0)
  const react = "sodium/registry/react/examples/x.tsx"
  assert.equal(checkBoundaries({ file: react, text: 'import { Button } from "@/components/ui/button"' }).length, 0)
  assert.equal(checkBoundaries({ file: react, text: 'import { createSignal } from "solid-js"' }).length, 1)
  assert.equal(checkBoundaries({ file: react, text: 'import { render } from "@solidjs/web"' }).length, 1)
  assert.equal(checkBoundaries({ file: react, text: 'import "react-dom/client"' }).length, 0)
})

test("shared code is framework-free and the registry never imports the site", () => {
  const shared = "sodium/registry/shared/lib/sodium-x.ts"
  assert.equal(checkBoundaries({ file: shared, text: 'import { definePrimitive } from "@ui-sdk/core"' }).length, 0)
  assert.equal(checkBoundaries({ file: shared, text: 'const m = await import("@ui-sdk/solid")' }).length, 1)
  assert.equal(checkBoundaries({ file: shared, text: 'export { x } from "react"' }).length, 1)
  assert.equal(checkBoundaries({ file: "sodium/scripts/x.ts", text: 'import "../../site/lib/search"' }).length, 1)
  assert.equal(checkBoundaries({ file: "sodium/tests/x.ts", text: 'import { a } from "@site/router"' }).length, 1)
  assert.equal(
    checkBoundaries({ file: "site/app.tsx", text: 'import { b } from "../sodium-mcp/src/server"' }).length,
    1,
  )
  assert.equal(checkBoundaries({ file: "site/app.tsx", text: 'import { c } from "@registry/registry"' }).length, 0)
})

test("timers are held to a per-file budget that only shrinks on its own", () => {
  const file = "sodium/registry/solid/ui/x.tsx"
  const text = "setTimeout(a, 1)\nwindow.setInterval(c, 3)"
  assert.deepEqual(checkTimers([{ file, text }], { [file]: 2 }, "budget.json"), [])
  assert.deepEqual(rules(checkTimers([{ file, text }], {}, "budget.json")), ["timer-budget"])
  const stale = checkTimers([{ file, text: "" }], { [file]: 2 }, "budget.json")
  assert.equal(stale[0].file, "budget.json")
  assert.deepEqual(lowerBudget([{ file, text: "setTimeout(a)" }], { [file]: 2, gone: 1 }), { [file]: 1 })
  assert.deepEqual(lowerBudget([{ file, text }], { [file]: 1 }), { [file]: 1 })
})

test("source, styles and configuration carry no comments", () => {
  const found = (file: string, text: string) => rules(checkComments({ file, text }))
  assert.deepEqual(found("site/x.ts", "x() // wait for layout"), ["no-comments"])
  assert.deepEqual(found("site/x.tsx", "/** Docs. */\nexport const A = () => <p>{/* note */}</p>"), [
    "no-comments",
    "no-comments",
  ])
  assert.deepEqual(found("site/x.ts", String.raw`const url = "https://example.com" + "/*1*/" + /\/\//.source`), [])
  assert.deepEqual(found("site/x.tsx", "export const A = () => <p>// shown as text</p>"), [])
  assert.deepEqual(found("sodium/registry/shared/ui/x.css", '.a { content: "/* no */"; } /* yes */'), ["no-comments"])
  assert.deepEqual(found(".oxlintrc.json", '{\n  // why\n  "$schema": "./node_modules/x"\n}'), ["no-comments"])
  assert.deepEqual(found("index.html", "<body><!-- note --></body>"), ["no-comments"])
  const license = readFileSync(new URL("../LICENSE", import.meta.url), "utf8").trim()
  assert.deepEqual(found("sodium/registry/shared/styles/theme.css", `/*!\n${license}\n*/\n@layer sodium;`), [])
  assert.deepEqual(found("sodium/registry/shared/styles/theme.css", "/*! Other banner */\n@layer sodium;"), [
    "no-comments",
  ])
})

test("scripts convert the unit of a time token before using it", () => {
  const found = (text: string) => rules(checkTokenTimes({ file: "site/x.ts", text }))
  for (const text of [
    'parseFloat(style.getPropertyValue("--sd-duration-slow")) || 300',
    'Number.parseFloat(\n  style.getPropertyValue("--sd-duration").trim(),\n)',
    'names.map((name) => Number.parseFloat(style.getPropertyValue(name)) * 4 + "ms")',
    'const raw = style.getPropertyValue("--sd-duration") || "300ms"\nplay({ duration: parseFloat(raw) })',
    '+style.getPropertyValue("--sd-split-flap-stagger")',
  ])
    assert.deepEqual(found(text), ["token-unit"], text)
  for (const text of [
    'tokenMs(style.getPropertyValue("--sd-duration-slow"))',
    'parseFloat(style.getPropertyValue("--sd-glow-reach"))',
    'parseFloat(style.getPropertyValue("--sd-flicker-grid-" + name))',
    'const ms = () => {\n  const raw = style.getPropertyValue("--sd-duration")\n  return parseFloat(raw) * (raw.endsWith("ms") ? 1 : 1000)\n}',
    'const a = () => style.getPropertyValue("--sd-duration")\nconst b = (raw: string) => parseFloat(raw)',
  ])
    assert.deepEqual(found(text), [], text)
})

test("motion CSS uses duration tokens and composited properties", () => {
  const file = "sodium/registry/shared/ui/x.css"
  const css = (text: string) => rules(checkMotionCss({ file, text }))
  assert.deepEqual(css(".a { transition: opacity var(--sd-duration) var(--sd-ease); }"), [])
  assert.deepEqual(css(".a { transition-delay: 0ms; animation-delay: calc(sibling-index() * 25ms); }"), [])
  assert.deepEqual(css(".a { transition: opacity 200ms ease; }"), ["motion-duration"])
  assert.deepEqual(css(".a { animation: spin 1.2s linear infinite; }"), ["motion-duration"])
  assert.deepEqual(css(".a { transition: width var(--sd-duration) var(--sd-ease); }"), ["motion-property"])
  assert.deepEqual(css(".a { transition-property: box-shadow, opacity; }"), ["motion-property"])
  assert.deepEqual(css(".a { transition: background-color var(--sd-duration) var(--sd-ease); }"), [])
  assert.deepEqual(css("@keyframes grow { from { height: 0 } to { height: 4rem } }"), ["motion-property"])
  assert.deepEqual(css("@keyframes haze { to { filter: blur(8px); opacity: 0 } }"), ["motion-property"])
  assert.deepEqual(css("@keyframes rise { from { translate: 0 4px; opacity: 0 } }"), [])
  const panel = ".p { transition: height var(--sd-duration) var(--sd-ease); }"
  assert.deepEqual(rules(checkMotionCss({ file: "sodium/registry/shared/ui/accordion.css", text: panel })), [])
})

test("motion checks inspect fallback properties without matching custom property names", () => {
  const css = (text: string) => rules(checkMotionCss({ file: "x.css", text }))
  assert.deepEqual(css(".a { transition: var(--t, width 5s); }"), ["motion-property"])
  assert.deepEqual(css(".a { transition-property: var(--t, var(--other, opacity, height)); }"), ["motion-property"])
  assert.deepEqual(css(".a { transition: var(--width, opacity) var(--sd-duration, 220ms); }"), [])
})

test("logical dimensions are layout properties in transitions and keyframes", () => {
  for (const property of ["inline-size", "block-size", "min-inline-size", "max-block-size"]) {
    const css = (text: string) => rules(checkMotionCss({ file: "x.css", text }))
    assert.deepEqual(css(`.a { transition: ${property} var(--sd-duration); }`), ["motion-property"])
    assert.deepEqual(css(`@keyframes grow { to { ${property}: 4rem } }`), ["motion-property"])
  }
})

test("quoted CSS text cannot create or hide motion declarations", () => {
  const file = "x.css"
  const text = String.raw`.a { content: "transition: width 3s"; }
.b { content: 'it\'s @keyframes grow { to { block-size: 4rem } }'; }
.c { transition: width var(--sd-duration); }`
  const violations = checkMotionCss({ file, text })
  assert.deepEqual(rules(violations), ["motion-property"])
  assert.equal(violations[0].line, 3)
  assert.deepEqual(checkBlockMotion({ file, text: '.a { content: "transition: width 3s"; }' }, false), [])
})

test("only published kinds of Markdown live in the repository", () => {
  const allowed = ["AGENTS.md", "sodium/DESIGN.md", "docs/layering.md", "skills/improve-ui/SKILL.md"]
  assert.deepEqual(checkMarkdown(allowed), [])
  assert.deepEqual(rules(checkMarkdown(["NOTES.md", "site/lib/PLAN.md", "docs/sub/x.md", "skills/private/SKILL.md"])), [
    "markdown",
    "markdown",
    "markdown",
    "markdown",
  ])
})

test("Modern Web Guidance findings fail unless excepted with a reason", () => {
  const scan = {
    guides: [
      {
        guideId: "js",
        rules: [
          {
            ruleId: "js/copying-array-methods",
            summary: "Use toSorted().",
            findings: [{ file: `${repoRoot}/sodium/registry/shared/lib/sodium-x.ts`, line: 4 }],
          },
        ],
      },
    ],
  }
  const [finding] = modernWebViolations(scan, [])
  assert.equal(finding.rule, "modern-web/js/copying-array-methods")
  assert.equal(finding.file, "sodium/registry/shared/lib/sodium-x.ts")
  assert.match(finding.message, /retrieve js/)
  const exception = { file: finding.file, rule: "js/copying-array-methods", reason: "fixture" }
  assert.deepEqual(modernWebViolations(scan, [exception]), [])
})

test("blocks and motion effects transition compositor properties only and never animate filters", () => {
  const block = (text: string, motion = false) =>
    rules(checkBlockMotion({ file: "sodium/registry/shared/ui/x.css", text }, motion))
  assert.deepEqual(
    block(".a { transition: opacity var(--sd-duration) linear(0, 1), translate var(--sd-duration); }"),
    [],
  )
  assert.deepEqual(block(".a { transition: color var(--sd-duration) var(--sd-ease); }"), ["block-motion"])
  assert.deepEqual(block(".a { backdrop-filter: blur(8px); }", true), ["block-motion"])
  assert.deepEqual(block(".a { filter: blur(24px); }"), ["block-motion"])
  assert.deepEqual(block(".a { filter: blur(24px); }", true), [])
  assert.deepEqual(block("@keyframes glow { to { filter: brightness(2) } }", true), ["block-motion"])
  assert.deepEqual(
    rules(checkBlockMotion({ file: "sodium/registry/shared/ui/button.css", text: ".a { transition: color 1s }" })),
    [],
  )
})

test("examples and variants export Example, and variants use their component", () => {
  const variant = "sodium/registry/solid/variants/avatar/stack.tsx"
  const good = 'import { Avatar } from "@/components/ui/avatar"\nexport function Example() {}'
  assert.deepEqual(checkDemo({ file: variant, text: good }), [])
  assert.deepEqual(rules(checkDemo({ file: variant, text: "export function Demo() {}" })), ["demo", "demo"])
  assert.deepEqual(checkDemo({ file: "sodium/registry/react/examples/avatar.tsx", text: "export { Example }" }), [])
  assert.deepEqual(checkDemo({ file: "sodium/registry/react/ui/avatar.tsx", text: "" }), [])
})

test("typefaces never arrive in a stylesheet at run time", () => {
  const sheets = (text: string) => rules(checkFontSheets({ file: "site/pages/x.tsx", text }))
  assert.deepEqual(sheets('const load = () => import("@fontsource-variable/jost/index.css")'), ["runtime-font-sheet"])
  assert.deepEqual(sheets('await Promise.all([film(), import("../../frames/kit/library/fonts.css")])'), [
    "runtime-font-sheet",
  ])
  assert.deepEqual(sheets('void import("@fontsource/tinos")'), ["runtime-font-sheet"])
  assert.deepEqual(sheets('import "./fonts.css"'), [])
  assert.deepEqual(sheets('import("@fontsource/tinos/files/tinos-latin-400-normal.woff2")'), [])
  assert.deepEqual(sheets('const load = () => import("./stage.css")'), [])
  assert.deepEqual(sheets("const code = 'import(\"@fontsource/tinos/latin-400.css\")'"), [])
})
