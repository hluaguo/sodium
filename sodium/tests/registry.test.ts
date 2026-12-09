import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { test } from "node:test"
import { join, posix } from "node:path"
import { fileURLToPath } from "node:url"
import {
  components,
  freeBlocks,
  dependenciesFor,
  filesFor,
  FRAMEWORK_INFO,
  FRAMEWORKS,
  registry,
  resolveDependencies,
} from "../registry/registry.ts"
import { VARIANTS, variantPath, variantsFor } from "../registry/variants.ts"
import { installPrompt, llmsTxt, registryUrl } from "../registry/agent-docs.ts"
import { SODIUM_TOKENS } from "../registry/tokens.ts"

import { packBento, type BentoItemSpec } from "../registry/shared/lib/sodium-bento.ts"
import { planQuote } from "../registry/shared/lib/sodium-subscription-plans.ts"
import { diffWords } from "../registry/shared/lib/sodium-artifact-review.ts"
import { researchBrief, findingSupported } from "../registry/shared/lib/sodium-research-workbench.ts"

const root = fileURLToPath(new URL("..", import.meta.url))
const source = (path: string) => readFileSync(join(root, "registry", path), "utf8")
const publicFile = (path: string) => readFileSync(join(root, "dist", path), "utf8")
const json = (path: string) => JSON.parse(publicFile(path))

const unique = (values: string[], what: string) =>
  assert.equal(new Set(values).size, values.length, `Duplicate ${what}`)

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
      const urls = [...prompt.matchAll(/^- (https?:\/\/\S+\.json)$/gm)].map((match) => match[1])
      assert.deepEqual(
        urls,
        resolveDependencies(item.name).map((dep) => registryUrl(base, framework, dep.name)),
      )
      assert.ok(!prompt.includes("optimizeDeps"), `${item.name}: shared Vite setup repeated`)
    }
  }
})

test("one registry defines both implementations and a single shared stylesheet per component", () => {
  unique(
    registry.map((item) => item.name),
    "registry item names",
  )
  for (const item of registry) {
    for (const dependency of item.registryDependencies) {
      assert.ok(
        registry.some((entry) => entry.name === dependency),
        `${item.name}: missing dependency ${dependency}`,
      )
    }
    for (const file of item.sharedFiles) {
      assert.ok(file.path.startsWith("shared/"), `${item.name}: non-shared asset ${file.path}`)
      source(file.path)
    }
    const targets = FRAMEWORKS.map((framework) => {
      const files = filesFor(item, framework)
      unique(
        files.map((file) => file.target),
        `${framework}/${item.name} targets`,
      )
      for (const file of item.implementations?.[framework] ?? []) {
        assert.ok(file.path.startsWith(`${framework}/`), `${item.name}: incorrect adapter source ${file.path}`)
        const code = source(file.path)
        for (const match of code.matchAll(/import\s+"\.\/([\w-]+\.css)"/g)) {
          assert.ok(
            item.sharedFiles.some((asset) => asset.target === `src/components/ui/${match[1]}`),
            `${file.path}: missing shared CSS ${match[1]}`,
          )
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

test("both themes emit every manifest token and map each Tailwind token to its CSS value", () => {
  const css = source("shared/styles/theme.css")
  const tailwind = source("shared/styles/theme-tailwind.css")
  const inlineTheme = tailwind.match(/@theme inline\s*\{([^}]+)\}/)?.[1]
  assert.ok(inlineTheme)
  for (const { cssVar, value, themeVar } of SODIUM_TOKENS) {
    const declaration = `${cssVar}: ${value};`
    assert.ok(css.includes(declaration), cssVar)
    assert.ok(tailwind.includes(declaration), cssVar)
    assert.ok(inlineTheme.includes(`${themeVar}: var(${cssVar});`), themeVar)
  }
})

for (const framework of FRAMEWORKS) {
  test(`${framework}: Tailwind v4 theme ships licensed CSS and replaces the transitive theme in prompts`, () => {
    const theme = json(`r/${framework}/theme-tailwind.json`)
    assert.equal(theme.type, "registry:style")
    assert.equal(theme.files.length, 1)
    const [file] = theme.files
    assert.equal(file.target, "src/styles/sodium-tailwind.css")
    for (const fragment of [
      readFileSync(join(root, "LICENSE"), "utf8").trim(),
      "@layer ui-sdk, theme, base, sodium, components, utilities;",
      '@import "tailwindcss";',
      "@theme inline",
      "@custom-variant",
      "@utility",
    ])
      assert.ok(file.content.includes(fragment), fragment)

    const base = "https://sodium.example"
    for (const item of components) {
      const plain = installPrompt(item.name, base, framework)
      const tailwind = installPrompt(item.name, base, framework, "tailwind")
      assert.equal(
        tailwind,
        plain.replace(registryUrl(base, framework, "theme"), registryUrl(base, framework, "theme-tailwind")),
      )
      assert.ok(!tailwind.includes(registryUrl(base, framework, "theme")), item.name)
    }
  })
  test(`${framework}: generated registry contains exactly the public items and installs the selected adapter`, () => {
    const prefix = `r/${framework}`
    const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
    const packages = { ...manifest.dependencies, ...manifest.devDependencies }
    const license = readFileSync(join(root, "LICENSE"), "utf8").trim()
    const theme = json(`${prefix}/theme.json`)
    assert.deepEqual(theme.dependencies, [`@ui-sdk/core@${packages["@ui-sdk/core"]}`])
    assert.ok(
      theme.files
        .find((file: { target: string }) => file.target === "src/styles/sodium.css")
        ?.content.includes(license),
    )
    const index = json(`${prefix}/index.json`)
    const catalog = json(`${prefix}/registry.json`)
    assert.equal(catalog.homepage, index.homepage)
    assert.deepEqual(
      catalog.items,
      registry.map((item) => ({
        name: item.name,
        type: item.type,
        title: item.title,
        description: item.description,
        files: filesFor(item, framework).map(({ path, target }) => ({
          path: `registry/${path}`,
          type: item.type,
          target,
        })),
      })),
    )
    assert.deepEqual(
      index.items.map((item: { name: string }) => item.name),
      registry.map((item) => item.name),
    )
    const expectedFiles = [
      "registry.json",
      "index.json",
      "llms-full.txt",
      ...registry.map((item) => `${item.name}.json`),
      ...components.map((item) => `${item.name}.md`),
    ]
    assert.deepEqual(readdirSync(join(root, "dist", prefix)).sort(), expectedFiles.sort())
    for (const item of registry) {
      const generated = json(`${prefix}/${item.name}.json`)
      assert.deepEqual(generated.dependencies, dependenciesFor(item, framework))
      if (item.type === "registry:ui") {
        assert.ok(resolveDependencies(item.name).some((dep) => dep.name === "theme"))
        const adapter = `@ui-sdk/${framework}`
        assert.ok(generated.dependencies.includes(`${adapter}@${packages[adapter]}`))
        for (const pkg of FRAMEWORK_INFO[framework].packages) {
          assert.ok(generated.dependencies.includes(pkg), `${framework}/${item.name}: missing setup dependency ${pkg}`)
        }
      }
      assert.deepEqual(
        generated.registryDependencies.map((url: string) => new URL(url).pathname),
        item.registryDependencies.map((dep) => `/r/${framework}/${dep}.json`),
      )
      assert.deepEqual(
        generated.files,
        filesFor(item, framework).map((file) => ({
          path: `registry/${file.path}`,
          type: item.type,
          target: file.target,
          content: source(file.path),
        })),
      )
      const chain = resolveDependencies(item.name)
      assert.equal(chain.at(-1)?.name, item.name)
      const installed = new Set(chain.flatMap((dep) => filesFor(dep, framework).map((file) => file.target)))
      for (const file of filesFor(item, framework)) {
        if (!/\.tsx?$/.test(file.target)) continue
        for (const [, specifier] of source(file.path).matchAll(
          /(?:\bfrom\s+|\bimport\s*)["']((?:@\/|\.{1,2}\/)[^"']+)["']/g,
        )) {
          const path = specifier.startsWith("@/")
            ? `src/${specifier.slice(2)}`
            : posix.join(posix.dirname(file.target), specifier)
          assert.ok(
            ["", ".ts", ".tsx"].some((ext) => installed.has(path + ext)),
            `${file.path}: missing installed import ${specifier}`,
          )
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
      const files = readdirSync(dir)
        .filter((file) => file.endsWith(".tsx"))
        .map((file) => file.slice(0, -4))
        .sort()
      assert.deepEqual(
        files,
        Object.keys(variants).sort(),
        `${framework}/${component}: variant files differ from the registry`,
      )
      const markdown = publicFile(`r/${framework}/${component}.md`)
      for (const variant of variantsFor(component)) {
        const code = source(variantPath(framework, component, variant.name))
        assert.match(
          code,
          /export \{ Example \}|export function Example/,
          `${framework}/${component}/${variant.name}: must export Example`,
        )
        assert.match(
          code,
          new RegExp(`from "@/components/ui/${component}"`),
          `${framework}/${component}/${variant.name}: must use ${component}`,
        )
        for (const [, dep] of code.matchAll(/from\s+"@\/components\/ui\/([\w-]+)"/g)) {
          assert.ok(
            components.some((entry) => entry.name === dep),
            `${framework}/${component}/${variant.name}: imports unknown component ${dep}`,
          )
        }
        assert.ok(
          markdown.includes(`### ${variant.title}`),
          `${framework}/${component}.md: missing variant ${variant.title}`,
        )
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
    ["", "A new paragraph"],
    ["Old text", ""],
    ["sync automatically when", "sync on their own when"],
    ["one  two", "one two"],
    ["you choose which version to keep.", "both versions are kept side by side for you to merge."],
    ["word ".repeat(1100), "other ".repeat(1100)],
  ]
  for (const [before, after] of pairs) {
    const segments = diffWords(before, after)
    assert.equal(
      segments
        .filter((s) => s.type !== "add")
        .map((s) => s.text)
        .join(""),
      before,
    )
    assert.equal(
      segments
        .filter((s) => s.type !== "del")
        .map((s) => s.text)
        .join(""),
      after,
    )
  }
})

test("a compiled brief excludes unread or excluded evidence", () => {
  const sources = [
    { id: "ready", title: "Reviewed transcript", status: "read" as const },
    { id: "pending", title: "Still collecting", status: "reading" as const },
  ]
  const findings = [
    { id: "one", text: "Supported", sources: ["ready", "pending"] },
    { id: "two", text: "Not verified", sources: ["pending"] },
  ]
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
    let depth = 0,
      start = 0
    for (let i = 0; i < value.length; i++) {
      if (value[i] === "(") depth++
      if (value[i] === ")") depth--
      if (value[i] === "," && depth === 0) {
        parts.push(value.slice(start, i))
        start = i + 1
      }
    }
    return [...parts, value.slice(start)]
  }
  for (const item of freeBlocks) {
    const css = item.sharedFiles
      .filter((f) => f.path.endsWith(".css"))
      .map((f) => source(f.path))
      .join("\n")
      .replace(/\/\*[\s\S]*?\*\//g, "")
    for (const [, value] of css.matchAll(/(?<![-\w])transition(?:-property)?:([^;{}]+);/g)) {
      for (const part of split(value)) {
        const property = part.trim().split(/\s+/)[0]
        assert.ok(compositor.has(property), `${item.name}: transition of ${property} is not compositor-only`)
      }
    }
    // Motion showcases may use static pre-blurred decoration, but never
    // animate a filter or use backdrop blur. Application blocks still avoid blur.
    if (item.category !== "Motion") assert.ok(!/filter\s*:\s*blur\(/.test(css), `${item.name}: avoid blur effects`)
    assert.ok(!/backdrop-filter\s*:\s*blur\(/.test(css), `${item.name}: avoid backdrop blur`)
    for (const keyframes of css.matchAll(/@keyframes\s+[^{}]+\{/g)) {
      let depth = 1
      const start = keyframes.index + keyframes[0].length
      let end = start
      for (; end < css.length && depth > 0; end++) {
        if (css[end] === "{") depth++
        if (css[end] === "}") depth--
      }
      assert.ok(!/\b(?:backdrop-)?filter\s*:/.test(css.slice(start, end)), `${item.name}: never animate filters`)
    }
    assert.ok(
      !/\b(?:transition|animation)(?:-duration|-delay)?:[^;{}]*\b[1-9]\d*(?:\.\d+)?(?:ms|s)\b/.test(css),
      `${item.name}: duration must use a token`,
    )
  }
})

test("subscription quote uses net annual savings and monthly equivalent without rounding each line separately", () => {
  const plans = [{ id: "team", name: "Team", price: { monthly: 10, annual: 100 }, features: {} }]
  const extras = [{ id: "storage", label: "Storage", price: { monthly: 1, annual: 20 } }]
  const quote = planQuote(
    plans,
    extras,
    { planId: "team", cycle: "annual", addOnIds: ["storage"] },
    { planId: "team", cycle: "monthly", addOnIds: ["storage"] },
  )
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
  assert.ok(scramble.every((char) => char.frames.length === 5))
  assert.equal(scramble.map((char) => char.frames.at(-1)).join(""), text)

  const shared = morphCharacters("letter")
  const reordering = morphCharacters("retell")
  assert.equal(new Set(shared.map((char) => char.key)).size, shared.length)
  assert.deepEqual(
    shared.filter((char) => reordering.some((next) => next.key === char.key)).map((char) => char.text),
    ["l", "e", "t", "e", "r"],
  )
})

test("bento bands fill every cell exactly once for mixed shapes and collection sizes", () => {
  const shapes: BentoItemSpec[] = [
    {},
    { shape: "wide" },
    { shape: "tall" },
    { shape: "tall", compactTall: true },
    { shape: "broad-tall" },
  ]
  function check(items: BentoItemSpec[]) {
    for (const tracks of [1, 2, 6] as const) {
      const placements = packBento(items, tracks)
      assert.equal(placements.length, items.length)
      const cells = new Set<number>()
      let rows = 0
      for (const { row, column, width, height } of placements) {
        assert.ok(row >= 1 && column >= 1 && width > 0 && height > 0 && column + width - 1 <= tracks)
        rows = Math.max(rows, row + height - 1)
        for (let y = row; y < row + height; y++) {
          for (let x = column; x < column + width; x++) {
            const cell = (y - 1) * tracks + x
            assert.ok(!cells.has(cell), "overlapping tiles")
            cells.add(cell)
          }
        }
      }
      assert.equal(cells.size, rows * tracks, "unoccupied cells")
    }
    if (items.length < 6) for (const shape of shapes) check([...items, shape])
  }
  check([])
})

test("bento keeps compact metrics one row tall when mixed with release activity", () => {
  const items: BentoItemSpec[] = [{}, { shape: "tall" }, { shape: "wide" }, {}, {}, {}]
  for (const tracks of [2, 6] as const) {
    for (const count of [4, 6]) {
      const tiles = packBento(items.slice(0, count), tracks)
      assert.deepEqual(
        tiles.map((tile) => tile.height),
        [1, 2, 1, 1, 1, 1].slice(0, count),
      )
    }
  }
})
