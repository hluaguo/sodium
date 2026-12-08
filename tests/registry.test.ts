import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { test } from "node:test"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { components, freeBlocks, dependenciesFor, filesFor, FRAMEWORKS, registry, resolveDependencies } from "../registry/registry.ts"
import { VARIANTS, variantPath, variantsFor } from "../registry/variants.ts"
import { installPrompt, llmsTxt, registryUrl } from "../registry/agent-docs.ts"

import { planQuote } from "../registry/shared/lib/sodium-subscription-plans.ts"
import { diffWords } from "../registry/shared/lib/sodium-artifact-review.ts"
import { researchBrief, findingSupported } from "../registry/shared/lib/sodium-research-workbench.ts"

const root = fileURLToPath(new URL("..", import.meta.url))
const source = (path: string) => readFileSync(join(root, "registry", path), "utf8")
const publicFile = (path: string) => readFileSync(join(root, "public", path), "utf8")
const json = (path: string) => JSON.parse(publicFile(path))

const unique = (values: string[], what: string) => assert.equal(new Set(values).size, values.length, `Duplicate ${what}`)

test("copy prompts delegate shared setup to llms.txt and retain framework-specific dependency order", () => {
  const base = "https://sodium.example"
  const setup = llmsTxt(base)
  assert.match(setup, /## Setup \(once per project\)/)
  assert.match(setup, /optimizeDeps: \{ exclude: \["@ui-sdk\/core"\] \}/)
  assert.match(setup, /src\/styles\/sodium.css/)
  for (const framework of FRAMEWORKS) {
    assert.ok(setup.includes(registryUrl(base, framework, "theme")))
    for (const item of components) {
      const prompt = installPrompt(item.name, base, framework)
      assert.ok(prompt.includes(`${base}/llms.txt`))
      assert.ok(prompt.includes(registryUrl(base, framework, item.name, "md")))
      const urls = [...prompt.matchAll(/^\- (https?:\/\/\S+\.json)$/gm)].map(match => match[1])
      assert.deepEqual(urls, resolveDependencies(item.name).map(dep => registryUrl(base, framework, dep.name)))
      assert.ok(!prompt.includes("optimizeDeps"), `${item.name}: shared Vite setup repeated`)
    }
  }
})

test("one registry defines both implementations and a single shared stylesheet per component", () => {
  unique(registry.map((item) => item.name), "registry item names")
  for (const item of registry) {
    for (const dependency of item.registryDependencies) {
      assert.ok(registry.some((entry) => entry.name === dependency), `${item.name}: missing dependency ${dependency}`)
    }
    for (const file of item.sharedFiles) {
      assert.ok(file.path.startsWith("shared/"), `${item.name}: non-shared asset ${file.path}`)
      source(file.path)
    }
    const targets = FRAMEWORKS.map((framework) => {
      const files = filesFor(item, framework)
      unique(files.map((file) => file.target), `${framework}/${item.name} targets`)
      for (const file of item.implementations?.[framework] ?? []) {
        assert.ok(file.path.startsWith(`${framework}/`), `${item.name}: incorrect adapter source ${file.path}`)
        const code = source(file.path)
        for (const match of code.matchAll(/import\s+"\.\/([\w-]+\.css)"/g)) {
          assert.ok(item.sharedFiles.some((asset) => asset.target === `src/components/ui/${match[1]}`), `${file.path}: missing shared CSS ${match[1]}`)
        }
      }
      if (item.type === "registry:ui") {
        assert.ok(item.implementations?.[framework]?.length, `${framework}/${item.name}: missing implementation`)
        assert.ok(source(`${framework}/examples/${item.name}.tsx`), `${framework}/${item.name}: missing example`)
      }
      return files.map((file) => file.target).sort()
    })
    assert.deepEqual(targets[0], targets[1], `${item.name}: framework install targets differ`)
  }
})

for (const framework of FRAMEWORKS) {
  test(`${framework}: generated registry contains exactly the public items and installs the selected adapter`, () => {
    const prefix = `r/${framework}`
    const index = json(`${prefix}/index.json`)
    assert.deepEqual(index.items.map((item: { name: string }) => item.name), registry.map((item) => item.name))
    const expectedFiles = ["index.json", "llms-full.txt", ...registry.map((item) => `${item.name}.json`), ...components.map((item) => `${item.name}.md`)]
    assert.deepEqual(readdirSync(join(root, "public", prefix)).sort(), expectedFiles.sort())
    for (const item of registry) {
      const generated = json(`${prefix}/${item.name}.json`)
      assert.deepEqual(generated.dependencies, dependenciesFor(item, framework))
      assert.deepEqual(generated.registryDependencies.map((url: string) => new URL(url).pathname), item.registryDependencies.map((dep) => `/r/${framework}/${dep}.json`))
      assert.deepEqual(generated.files, filesFor(item, framework).map((file) => ({
        path: `registry/${file.path}`,
        type: item.type,
        target: file.target,
        content: source(file.path),
      })))
      const chain = resolveDependencies(item.name)
      assert.equal(chain.at(-1)?.name, item.name)
      const installed = new Set(chain.flatMap((dep) => filesFor(dep, framework).map((file) => file.target)))
      for (const file of filesFor(item, framework)) {
        if (!file.target.endsWith(".tsx")) continue
        for (const [, helper] of source(file.path).matchAll(/from\s+"@\/lib\/(sodium-[\w-]+)"/g)) {
          assert.ok(installed.has(`src/lib/${helper}.ts`), `${framework}/${item.name}: missing shared helper ${helper}`)
        }
        for (const [, dep] of source(file.path).matchAll(/from\s+"\.\/([\w-]+)"/g)) {
          assert.ok(installed.has(`src/components/ui/${dep}.tsx`), `${framework}/${item.name}: missing local dependency ${dep}`)
        }
      }
    }
  })
}

test("every variant ships for both frameworks, imports real components and reaches the Markdown docs", () => {
  for (const [component, variants] of Object.entries(VARIANTS)) {
    const item = registry.find((entry) => entry.name === component)
    assert.ok(item?.type === "registry:ui", `variants for unknown component ${component}`)
    unique(Object.values(variants), `${component} variant titles`)
    for (const framework of FRAMEWORKS) {
      const dir = join(root, "registry", framework, "variants", component)
      const files = readdirSync(dir).filter((file) => file.endsWith(".tsx")).map((file) => file.slice(0, -4)).sort()
      assert.deepEqual(files, Object.keys(variants).sort(), `${framework}/${component}: variant files differ from the registry`)
      const markdown = publicFile(`r/${framework}/${component}.md`)
      for (const variant of variantsFor(component)) {
        const code = source(variantPath(framework, component, variant.name))
        assert.match(code, /export \{ Example \}|export function Example/, `${framework}/${component}/${variant.name}: must export Example`)
        assert.match(code, new RegExp(`from "@/components/ui/${component}"`), `${framework}/${component}/${variant.name}: must use ${component}`)
        for (const [, dep] of code.matchAll(/from\s+"@\/components\/ui\/([\w-]+)"/g)) {
          assert.ok(components.some((entry) => entry.name === dep), `${framework}/${component}/${variant.name}: imports unknown component ${dep}`)
        }
        assert.ok(markdown.includes(`### ${variant.title}`), `${framework}/${component}.md: missing variant ${variant.title}`)
      }
    }
  }
})

test("free blocks have public source, a complete example and verified agent steps", () => {
  assert.ok(freeBlocks.length > 0)
  for (const item of freeBlocks) {
    assert.ok(item.category === "Blocks" || item.category === "Motion")
    assert.equal(item.type, "registry:ui")
    assert.ok(item.block!.features.length > 0)
    assert.ok(item.block!.steps.length > 0)
    assert.ok(item.agent?.actions.length)
    for (const framework of FRAMEWORKS) {
      assert.ok(json(`r/${framework}/${item.name}.json`).files.length >= 2)
      assert.ok(publicFile(`r/${framework}/${item.name}.md`).includes(item.title))
    }
  }
})

test("artifact comparison preserves both complete versions, including whitespace", () => {
  const pairs = [
    ["", "A new paragraph"], ["Old text", ""], ["sync automatically when", "sync on their own when"],
    ["one  two", "one two"], ["you choose which version to keep.", "both versions are kept side by side for you to merge."],
    ["word ".repeat(1100), "other ".repeat(1100)],
  ]
  for (const [before, after] of pairs) {
    const segments = diffWords(before, after)
    assert.equal(segments.filter(s => s.type !== "add").map(s => s.text).join(""), before)
    assert.equal(segments.filter(s => s.type !== "del").map(s => s.text).join(""), after)
  }
})

test("a compiled brief excludes unread or excluded evidence", () => {
  const sources = [
    { id: "ready", title: "Reviewed transcript", status: "read" as const },
    { id: "pending", title: "Still collecting", status: "reading" as const },
  ]
  const findings = [{ id: "one", text: "Supported", sources: ["ready", "pending"] }, { id: "two", text: "Not verified", sources: ["pending"] }]
  const verdicts = { one: "kept" as const, two: "kept" as const }
  const review = { excluded: [], verdicts }
  assert.ok(findingSupported(findings[0], sources, review))
  assert.ok(!findingSupported(findings[1], sources, review))
  assert.deepEqual(researchBrief(sources, findings, review), { findings: [findings[0]], sources: [sources[0]] })
  assert.deepEqual(researchBrief(sources, findings, { excluded: ["ready"], verdicts }), { findings: [], sources: [] })
})

test("free compositions and presentation effects only transition compositor properties", () => {
  const compositor = new Set(["transform", "translate", "scale", "rotate", "opacity", "none"])
  // A comma inside linear()/cubic-bezier()/var() is not a new transition.
  const split = (value: string) => {
    const parts: string[] = []
    let depth = 0, start = 0
    for (let i = 0; i < value.length; i++) {
      if (value[i] === "(") depth++
      if (value[i] === ")") depth--
      if (value[i] === "," && depth === 0) { parts.push(value.slice(start, i)); start = i + 1 }
    }
    return [...parts, value.slice(start)]
  }
  for (const item of freeBlocks) {
    const css = item.sharedFiles.filter(f => f.path.endsWith(".css")).map(f => source(f.path)).join("\n").replace(/\/\*[\s\S]*?\*\//g, "")
    for (const [, value] of css.matchAll(/(?<![-\w])transition(?:-property)?:([^;{}]+);/g)) {
      for (const part of split(value)) {
        const property = part.trim().split(/\s+/)[0]
        assert.ok(compositor.has(property), `${item.name}: transition of ${property} is not compositor-only`)
      }
    }
    assert.ok(!/filter\s*:\s*blur\(/.test(css), `${item.name}: avoid blur effects`)
    assert.ok(!/\b(?:transition|animation)(?:-duration|-delay)?:[^;{}]*\b[1-9]\d*(?:\.\d+)?(?:ms|s)\b/.test(css), `${item.name}: duration must use a token`)
  }
})

test("subscription quote uses net annual savings and monthly equivalent without rounding each line separately", () => {
  const plans = [{ id: "team", name: "Team", price: { monthly: 10, annual: 100 }, features: {} }]
  const extras = [{ id: "storage", label: "Storage", price: { monthly: 1, annual: 20 } }]
  const quote = planQuote(plans, extras, { planId: "team", cycle: "annual", addOnIds: ["storage"] },
    { planId: "team", cycle: "monthly", addOnIds: ["storage"] })
  assert.equal(quote.total, 120)
  assert.equal(quote.perMonth, 10)
  assert.equal(quote.annualSavings, 12)
  assert.equal(quote.change, "switch")
})

test("kinetic typography preserves graphemes, deterministically resolves text and keeps shared slots", async () => {
  const { rollingCharacters } = await import("../registry/shared/lib/sodium-rolling-text.ts")
  const { scrambleCharacters } = await import("../registry/shared/lib/sodium-text-scramble.ts")
  const { morphCharacters } = await import("../registry/shared/lib/sodium-text-morph.ts")

  const text = "A e\u0301 👩‍💻"
  assert.deepEqual(rollingCharacters(text), ["A", " ", "e\u0301", " ", "👩‍💻"])
  const scramble = scrambleCharacters(text)
  assert.deepEqual(scrambleCharacters(text), scramble)
  assert.ok(scramble.every(char => char.frames.length === 5))
  assert.equal(scramble.map(char => char.frames.at(-1)).join(""), text)

  const shared = morphCharacters("letter")
  const reordering = morphCharacters("retell")
  assert.equal(new Set(shared.map(char => char.key)).size, shared.length)
  assert.deepEqual(shared.filter(char => reordering.some(next => next.key === char.key)).map(char => char.text), ["l", "e", "t", "e", "r"])
})
