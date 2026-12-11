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
  REGISTRY_LAYERS,
  resolveDependencies,
} from "../registry/registry.ts"
import { VARIANTS, variantPath, variantsFor } from "../registry/variants.ts"
import { installPrompt, llmsTxt, registryUrl } from "../registry/agent-docs.ts"
import { SODIUM_TOKENS } from "../registry/tokens.ts"

import { packBento, type BentoItemSpec } from "../registry/shared/lib/sodium-bento.ts"
import { planQuote } from "../registry/shared/lib/sodium-subscription-plans.ts"
import { diffWords } from "../registry/shared/lib/sodium-artifact-review.ts"
import { researchBrief, findingSupported } from "../registry/shared/lib/sodium-research-workbench.ts"
import { toCsv } from "../registry/shared/lib/sodium-csv.ts"
import {
  formatTraceTime,
  layoutTraceLanes,
  summarizeTrace,
  type TraceSpan,
} from "../registry/shared/lib/sodium-execution-inspector.ts"
import { contextUsage } from "../registry/shared/lib/sodium-context-usage-meter.ts"
import { mosaicGrid, mosaicStatus } from "../registry/shared/lib/sodium-mosaic-reveal.ts"
import {
  allPrompts,
  cleanPromptDraft,
  filterPrompts,
  groupPrompts,
  promptCategories,
  promptCategoryValue,
} from "../registry/shared/lib/sodium-prompt-library.ts"
import {
  feedbackVoteLabel,
  feedbackVotes,
  rankFeedback,
  formatFeedbackVotes,
} from "../registry/shared/lib/sodium-feedback-roadmap.ts"

import { createPendingAction } from "../registry/shared/lib/sodium-pending-action.ts"

const root = fileURLToPath(new URL("..", import.meta.url))
const source = (path: string) => readFileSync(join(root, "registry", path), "utf8")
const publicFile = (path: string) => readFileSync(join(root, "dist", path), "utf8")
const json = (path: string) => JSON.parse(publicFile(path))

const unique = (values: string[], what: string) =>
  assert.equal(new Set(values).size, values.length, `Duplicate ${what}`)

test("CSV exports preserve delimiters, quotes and line breaks inside cells", () => {
  assert.equal(
    toCsv([
      ["model", "tokens"],
      ['Atlas, "Pro"', 42],
      ["a\rb\nc", 0],
    ]),
    'model,tokens\n"Atlas, ""Pro""",42\n"a\rb\nc",0',
  )
  assert.equal(toCsv([]), "")
})

test("trace metrics include nested spans and measure overlapping work once", () => {
  const child = { value: "inner", label: "Inner", start: 200, duration: 50 }
  const parent = { value: "outer", label: "Outer", start: 150, duration: 300, children: [child] }
  assert.deepEqual(summarizeTrace([parent]), { rows: [parent, child], elapsed: 300 })
  assert.deepEqual(summarizeTrace([]), { rows: [], elapsed: 0 })
})

const agents = [
  { id: "lead", label: "Lead", context: "2K", cost: "$0.02" },
  { id: "worker", label: "Worker" },
]

const span = (value: string, start: number, duration: number, rest: Partial<TraceSpan> = {}): TraceSpan => ({
  value,
  label: value,
  start,
  duration,
  ...rest,
})

test("parallel execution lanes share an elapsed axis across nested work and orchestration", () => {
  const spans = [
    span("fork", 100, 100, { lane: "lead", kind: "fork" }),
    span("wait", 200, 300, { lane: "lead", kind: "wait" }),
    span("read", 200, 200, { lane: "worker", children: [span("fetch", 240, 20)] }),
    span("join", 500, 100, { lane: "lead", kind: "join" }),
  ]
  const layout = layoutTraceLanes(spans, agents)
  assert.equal(layout.start, 100)
  assert.equal(layout.elapsed, 500)
  assert.equal(summarizeTrace(spans).elapsed, 500)
  const [lead, worker] = layout.lanes
  assert.equal(lead.context, "2K")
  assert.equal(lead.cost, "$0.02")
  assert.deepEqual(
    lead.tracks.flat().map((item) => item.kind),
    ["fork", "wait", "join"],
  )
  const waiting = lead.tracks.flat().find((item) => item.kind === "wait")!
  const reading = worker.tracks.flat().find((item) => item.span.value === "read")!
  assert.equal(reading.offset, waiting.offset)
  assert.equal(waiting.size, 0.6)
  assert.equal(reading.size, 0.4)
  assert.equal(worker.tracks.length, 2, "overlapping child remains separately selectable")
  assert.ok(worker.tracks.flat().some((item) => item.span.value === "fetch"))
  assert.equal(formatTraceTime(500), "500 ms")
  assert.equal(formatTraceTime(2250), "2.25 s")
})

test("short or zero-length spans preserve their actual range and have distinct bounded hit targets", () => {
  const spans = [
    span("slow", 0, 1000, { lane: "worker" }),
    span("short", 995, 1, { lane: "worker" }),
    span("event", 1000, 0, { lane: "worker" }),
    span("invalid lane", 20, 40, { lane: "elsewhere" }),
  ]
  const layout = layoutTraceLanes(spans, agents)
  assert.equal(layout.lanes.length, 3)
  assert.equal(layout.lanes[2].label, "Unassigned")
  const worker = layout.lanes[1]
  assert.equal(worker.tracks.length, 3)
  for (const track of worker.tracks) {
    for (let i = 0; i < track.length; i++) {
      const item = track[i]
      assert.ok(item.hitOffset >= 0)
      assert.ok(item.hitSize >= 0.1)
      assert.ok(item.hitOffset + item.hitSize <= 1 + 1e-9)
      assert.ok(item.hitOffset <= item.offset + 1e-9)
      assert.ok(item.offset + item.size <= item.hitOffset + item.hitSize + 1e-9)
      if (i > 0) assert.ok(track[i - 1].hitOffset + track[i - 1].hitSize <= item.hitOffset + 1e-9)
    }
  }
  const mark = worker.tracks.flat().find((item) => item.span.value === "event")!
  assert.equal(mark.offset, 1)
  assert.equal(mark.size, 0)
  assert.equal(mark.hitOffset, 0.9)
  const short = worker.tracks.flat().find((item) => item.span.value === "short")!
  assert.equal(short.size, 0.001)
})

test("empty and zero-duration runs have a finite shared axis", () => {
  const empty = layoutTraceLanes([], agents)
  assert.equal(empty.start, 0)
  assert.equal(empty.elapsed, 0)
  assert.ok(empty.lanes.every((lane) => lane.tracks.length === 0))
  const layout = layoutTraceLanes([span("event", 50, 0)], agents)
  assert.equal(layout.start, 50)
  assert.equal(layout.elapsed, 0)
  const marker = layout.lanes.at(-1)!.tracks[0][0]
  assert.equal(marker.offset, 0)
  assert.equal(marker.size, 0)
  assert.equal(marker.hitSize, 0.1)
})

test("context compaction aligns retained, removed, and new token categories", () => {
  const before = [
    { label: "System", tokens: 12_000 },
    { label: "Messages", tokens: 64_000 },
    { label: "Attachments", tokens: 8_000 },
  ]
  const after = [
    { label: "System", tokens: 12_000 },
    { label: "Messages", tokens: 20_000 },
    { label: "Summary", tokens: 4_000 },
  ]
  const result = contextUsage(after, 128_000, before)
  assert.equal(result.total, 36_000)
  assert.equal(result.beforeTotal, 84_000)
  assert.equal(result.remaining, 92_000)
  assert.equal(result.delta, -48_000)
  assert.deepEqual(
    result.rows.map(({ label, delta }) => [label, delta]),
    [
      ["System", 0],
      ["Messages", -44_000],
      ["Summary", 4000],
      ["Attachments", -8000],
    ],
  )
  assert.equal(contextUsage([{ label: "Bad", tokens: Number.NaN }], 0).total, 0)
  assert.equal(
    contextUsage(
      [
        { label: "Repeated", tokens: 5 },
        { label: "Repeated", tokens: 10 },
      ],
      20,
    ).total,
    15,
  )
})

test("mosaic readiness uses real image load and bounded deterministic geometry", () => {
  assert.deepEqual(mosaicGrid(8, 6), mosaicGrid(8, 6))
  assert.equal(mosaicGrid(99, 99).tiles.length, 16 * 12)
  assert.equal(mosaicGrid(1, 1).tiles.length, 4)
  assert.equal(mosaicStatus("ready", true, "loading"), "loading")
  assert.equal(mosaicStatus("loading", true, "ready"), "loading")
  assert.equal(mosaicStatus("ready", true, "ready"), "ready")
  assert.equal(mosaicStatus("ready", false, "ready"), "loading")
  assert.equal(mosaicStatus("ready", true, "error"), "error")
})

test("saved prompts search title, category and text without mutating caller records", () => {
  const prompts = [
    { id: "a", title: "Review changes", category: "Engineering", text: "Find edge cases and risks." },
    { id: "b", title: "Summarize notes", category: "Writing", text: "Review the meeting decisions." },
    { id: "c", title: "Refine draft", category: " all ", text: "Review tone." },
  ]
  assert.deepEqual(
    filterPrompts(prompts, " REVIEW risk", allPrompts).map((prompt) => prompt.id),
    ["a"],
  )
  assert.deepEqual(
    filterPrompts(prompts, "review", promptCategoryValue("Writing")).map((prompt) => prompt.id),
    ["b"],
  )
  assert.deepEqual(
    filterPrompts(prompts, "", promptCategoryValue("all")).map((prompt) => prompt.id),
    ["c"],
  )
  assert.equal(promptCategories(prompts).length, 4)
  assert.deepEqual(
    groupPrompts([...prompts, { ...prompts[0], id: "d" }]).map((group) => [
      group.category,
      group.prompts.map((prompt) => prompt.id),
    ]),
    [
      ["Engineering", ["a", "d"]],
      ["Writing", ["b"]],
      ["all", ["c"]],
    ],
  )
  assert.equal(prompts[2].category, " all ")
  assert.equal(cleanPromptDraft({ title: " ", category: "Writing", text: "Hello" }), undefined)
  assert.deepEqual(cleanPromptDraft({ title: " Draft ", category: " Writing ", text: " Body " }), {
    title: "Draft",
    category: "Writing",
    text: "Body",
  })
})

test("feedback ranking preserves ties, normalizes tallies, and distinguishes duplicate titles", () => {
  const requests = [
    { id: "a", title: "Export", votes: 24, createdAt: 2 },
    { id: "b", title: "Export", votes: 24, createdAt: 3 },
    { id: "c", title: "Shortcuts", votes: 60 },
    { id: "d", title: "Digest", votes: -1, createdAt: 1 },
  ]
  assert.deepEqual(
    rankFeedback(requests, "votes").map((request) => request.id),
    ["c", "a", "b", "d"],
  )
  assert.deepEqual(
    rankFeedback(requests, "recent").map((request) => request.id),
    ["b", "a", "d", "c"],
  )
  assert.deepEqual(
    requests.map((request) => request.id),
    ["a", "b", "c", "d"],
  )
  assert.equal(feedbackVotes(Number.NaN), 0)
  assert.equal(feedbackVotes(-1), 0)
  assert.equal(formatFeedbackVotes(12000), "12K")
  assert.equal(feedbackVoteLabel(requests[0], requests), "Vote for Export (a)")
  assert.equal(feedbackVoteLabel(requests[2], requests), "Vote for Shortcuts")
})

test("pending actions reject duplicate submissions and recover after a provider failure", async () => {
  const pending: boolean[] = []
  const errors: string[] = []
  const run = createPendingAction(
    (value) => pending.push(value),
    (message) => errors.push(message),
  )
  const waiting = run(async () => {
    throw new Error("Service unavailable")
  })
  let calls = 0
  await run(() => calls++)
  assert.equal(calls, 0)
  await waiting
  await run(() => calls++)
  assert.equal(calls, 1)
  assert.deepEqual(pending, [true, false, true, false])
  assert.deepEqual(errors, ["", "Service unavailable", ""])
})

test("each block installs its own styles alongside the common shell", () => {
  const selectors = {
    "agent-composer": "[data-block-composer-stage]",
    "agent-workspace": "[data-block-workspace-tree]",
    "approval-inbox": '[data-sodium-block="approval-inbox"]',
    "document-processing-desk": "[data-block-tabs]",
    "evaluation-dashboard": "[data-block-eval-svg]",
    "execution-inspector": '[data-slot="waterfall"]',
    "usage-dashboard": "[data-block-chart-plot]",
    "workflow-editor": "[data-block-step-list]",
  }
  for (const [name, selector] of Object.entries(selectors)) {
    const styles = registry.find((item) => item.name === name)!.sharedFiles.filter((file) => file.path.endsWith(".css"))
    assert.ok(styles.some((file) => file.path === "shared/ui/block-layout.css"))
    assert.ok(
      styles.every((file) => !file.target.endsWith("/block-shell.css")),
      "Preserve previously installed block styles",
    )
    assert.ok(styles.some((file) => file.path === `shared/ui/${name}.css` && source(file.path).includes(selector)))
    const css = styles.map((file) => source(file.path)).join("\n")
    for (const [other, marker] of Object.entries(selectors))
      if (other !== name) assert.ok(!css.includes(marker), `${name} ships ${other} styles`)
  }
})

test("block examples own their sample records and simulated replies", () => {
  const fixtures = {
    "agent-composer": "Draft prepared. Review the project milestones",
    "agent-workspace": "Summarize the brief.",
    "execution-inspector": "RUN-0248",
    "approval-inbox": "AR-104",
    "evaluation-dashboard": "EV-01",
    "document-processing-desk": "invoice-1042.pdf",
    "usage-dashboard": "684000",
    "workflow-editor": "Receive request",
    "audit-log": "evt_8f2a41",
    "account-settings": "Firefox on macOS",
    "api-keys": "Analytics export",
    "status-page": "webhooks-delayed",
    "sign-in": "demoSignIn",
    "interactive-accordion-gallery": "Interlocking elliptical paths",
  }
  for (const framework of FRAMEWORKS) {
    const installed = new Set<string>()
    for (const [name, record] of Object.entries(fixtures)) {
      assert.ok(source(`${framework}/examples/${name}.tsx`).includes(record), name)
      for (const item of resolveDependencies(name)) {
        for (const file of filesFor(item, framework)) installed.add(file.path)
      }
    }
    for (const path of installed) {
      const code = source(path)
      for (const record of Object.values(fixtures))
        assert.ok(!code.includes(record), `${path} contains fixture ${record}`)
    }
  }
})

test("copy prompts delegate shared setup to llms.txt and retain framework-specific dependency order", () => {
  const base = "https://sodium.example"
  const setup = llmsTxt(base)
  assert.match(setup, /## Setup \(once per project\)/)
  assert.match(setup, /optimizeDeps: \{ exclude: \["@ui-sdk\/core"\] \}/)
  assert.match(setup, /src\/styles\/sodium.css/)
  for (const framework of FRAMEWORKS) {
    assert.ok(setup.includes(registryUrl(base, framework, "theme")))
    for (const item of registry) {
      const prompt = installPrompt(item.name, base, framework)
      assert.ok(prompt.includes(`${base}/llms.txt`))
      assert.equal(prompt.includes(registryUrl(base, framework, item.name, "md")), item.type === "registry:ui")
      const urls = [...prompt.matchAll(/^- (https?:\/\/\S+\.json)$/gm)].map((match) => match[1])
      assert.deepEqual(
        urls,
        resolveDependencies(item.name).map((dep) => registryUrl(base, framework, dep.name)),
      )
      assert.ok(!prompt.includes("optimizeDeps"), `${item.name}: shared Vite setup repeated`)
    }
  }
})

test("composition layers describe reuse independently of the catalog route", () => {
  const byName = new Map(registry.map((item) => [item.name, item]))
  assert.equal(byName.get("hover-collection")?.layer, "primitive")
  assert.equal(byName.get("bento")?.layer, "primitive")
  assert.equal(byName.get("interactive-accordion-gallery")?.layer, "component")
  assert.equal(byName.get("toggle")?.layer, "component")
  assert.equal(byName.get("text-highlight")?.layer, "component")
  assert.equal(byName.get("comparison-table")?.layer, "block")
  for (const item of registry) {
    if (item.type === "registry:style") {
      assert.equal(item.layer, null)
      continue
    }
    assert.ok(item.layer && REGISTRY_LAYERS.includes(item.layer), item.name)
    for (const name of item.registryDependencies) {
      const dependency = byName.get(name)
      assert.ok(dependency, name)
      if (dependency.layer) {
        assert.ok(
          REGISTRY_LAYERS.indexOf(dependency.layer) <= REGISTRY_LAYERS.indexOf(item.layer),
          `${item.name} depends on a higher layer: ${name}`,
        )
      }
    }
  }
})

test("one registry defines both implementations and their shared stylesheets", () => {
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
    const primitiveOwners = new Map(
      registry
        .filter((item) => item.layer === "primitive")
        .flatMap((item) => filesFor(item, framework).map((file) => [file.target, item.name] as const)),
    )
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
        meta: { layer: item.layer },
        files: filesFor(item, framework).map(({ path, target }) => ({
          path: `registry/${path}`,
          type: item.type,
          target,
        })),
      })),
    )
    assert.deepEqual(
      index.items.map((item: { name: string; meta: { layer: string | null } }) => [item.name, item.meta.layer]),
      registry.map((item) => [item.name, item.layer]),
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
      assert.equal(generated.meta.layer, item.layer)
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
        const owner = primitiveOwners.get(file.target)
        if (owner) assert.equal(item.name, owner, `${item.name} bundles the public primitive ${owner}`)
        if (!/\.tsx?$/.test(file.target)) continue
        for (const [, specifier] of source(file.path).matchAll(
          /(?:\bfrom\s+|\bimport\s*)["']((?:@\/|\.{1,2}\/)[^"']+)["']/g,
        )) {
          const path = specifier.startsWith("@/")
            ? `src/${specifier.slice(2)}`
            : posix.join(posix.dirname(file.target), specifier)
          const target = ["", ".ts", ".tsx"].map((ext) => path + ext).find((candidate) => installed.has(candidate))
          assert.ok(target, `${file.path}: missing installed import ${specifier}`)
          const primitive = primitiveOwners.get(target)
          if (primitive && primitive !== item.name) {
            assert.ok(item.registryDependencies.includes(primitive), `${file.path}: declare dependency on ${primitive}`)
          }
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
