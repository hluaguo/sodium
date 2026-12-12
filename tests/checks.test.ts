import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { browserTests, changeSet, affectedPlan, fullPlan, parseShard, shardTests } from "../scripts/checks.ts"
import { registryChanges, sitePreviewFiles } from "../scripts/component-checks.ts"

test("changed checks include consumers and fall back to the full gate for shared or unknown inputs", () => {
  const affectedChecks = (files: string[]) => affectedPlan(files).checks
  assert.deepEqual(affectedPlan([]), { checks: [] })
  assert.deepEqual(affectedPlan(["README.md", "docs/layering.md"]), { checks: ["format"] })
  assert.deepEqual(affectedPlan(["skills/improve-ui/SKILL.md"]), {
    checks: ["format", "runner", "site", "mcp", "mcpBuild", "build"],
  })
  assert.deepEqual(affectedPlan(["sodium-mcp/README.md"]), { checks: ["format", "build"] })
  assert.deepEqual(affectedChecks(["sodium-mcp/tests/harness.ts"]), [
    "format",
    "site",
    "mcp",
    "mcpBuild",
    "build",
    "smoke",
  ])
  assert.deepEqual(affectedPlan(["tests/motion/motion.spec.ts"]), {
    checks: ["format", "site", "build", "motion"],
  })
  assert.deepEqual(affectedChecks(["tests/playgrounds/playgrounds.spec.ts", "tests/motion/motion.spec.ts"]), [
    "format",
    "site",
    "build",
    "motion",
    "playgrounds",
  ])
  assert.deepEqual(affectedChecks(["site/app.tsx", "sodium-mcp/src/server.ts"]), [
    "format",
    "site",
    "mcp",
    "mcpBuild",
    "build",
    "smoke",
    "motion",
    "playgrounds",
  ])
  assert.deepEqual(affectedPlan(["sodium/registry/tokens.ts"]), {
    checks: ["format", "site", "registry", "mcpBuild", "install", "build", "parity", "smoke", "motion", "playgrounds"],
    mcpSiteOnly: true,
  })
  for (const file of ["pnpm-lock.yaml", "sodium-mcp/package.json", "new-tool.ts"])
    assert.deepEqual(affectedPlan(["README.md", file]), fullPlan)
})

test("component browser cases follow file ownership, transitive installs and demo-only dependencies", () => {
  const previews = (...paths: string[]) => affectedPlan(paths.map((path) => `sodium/registry/${path}`)).components
  assert.deepEqual(previews("shared/ui/folio-turn.css"), ["folio-turn"])
  assert.deepEqual(previews("solid/examples/input.tsx", "react/variants/input/disabled.tsx"), ["input"])
  const buttons = previews("react/ui/button.tsx")!
  assert.ok(buttons.includes("folio-turn"), "installed dependency")
  assert.ok(buttons.includes("animated-number"), "variant-only dependency")
  assert.ok(previews("shared/lib/sodium-clipboard.ts")!.includes("conversation"), "transitive demo consumer")
  assert.ok(previews("shared/ui/switch.css")!.includes("collapsible"), "hand-written playground consumer")
  assert.deepEqual(previews("solid/examples/folio-turn.tsx", "shared/ui/dot-matrix.css")?.sort(), [
    "dot-matrix",
    "folio-turn",
  ])
  for (const path of ["registry.ts", "shared/styles/theme.css", "shared/lib/sodium-bento.ts", "solid/ui/deleted.tsx"])
    assert.equal(previews("solid/ui/folio-turn.tsx", path), undefined)
  assert.equal(affectedPlan(["site/playgrounds.tsx", "sodium/registry/solid/examples/input.tsx"]).components, undefined)
})

test("Git selection covers branch commits, both sides of renames, working edits and non-ignored new paths", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "sodium-ci-test-"))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const git = (...args: string[]) =>
    execFileSync(
      "git",
      ["-c", "user.name=CI", "-c", "user.email=ci@example.invalid", "-c", "commit.gpgsign=false", ...args],
      { cwd, stdio: "pipe" },
    )
  const write = (name: string, text: string) => writeFileSync(join(cwd, name), text)
  git("init", "--initial-branch=base")
  write("old.ts", "original")
  write("edited.ts", "original")
  write(".gitignore", "ignored\n")
  git("add", ".")
  git("commit", "-m", "base")
  git("switch", "-c", "work")
  write("committed.ts", "committed")
  git("add", "committed.ts")
  git("commit", "-m", "branch change")
  git("switch", "base")
  write("upstream.ts", "base only")
  git("add", "upstream.ts")
  git("commit", "-m", "upstream change")
  git("switch", "work")
  git("mv", "old.ts", "renamed.ts")
  write("edited.ts", "working edit")
  write("new\npath.ts", "new")
  write("ignored", "")
  const local = ["old.ts", "renamed.ts", "edited.ts", "new\npath.ts"]
  assert.deepEqual(changeSet("HEAD", cwd).files.sort(), local.sort())
  assert.deepEqual(changeSet("base", cwd).files.sort(), [...local, "committed.ts"].sort())
})

test("adapter changes exercise both frameworks, isolated installs and the published bridge", () => {
  const plan = affectedPlan(["sodium/registry/react/ui/dialog.tsx"])
  assert.ok(plan.components?.includes("dialog"))
  for (const gate of ["parity", "install", "smoke"]) {
    assert.ok(
      plan.checks.some((id) => id === gate),
      gate,
    )
    assert.ok(
      fullPlan.checks.some((id) => id === gate),
      gate,
    )
  }
})

test("isolated test changes don't start unrelated builds or browsers", () => {
  const checks = (path: string) => affectedPlan([path]).checks
  assert.deepEqual(checks("tests/catalog.test.ts"), ["format", "runner", "site"])
  for (const path of ["sodium-mcp/tests/unit/pure.test.ts", "sodium-mcp/tests/refinements.ts"])
    assert.deepEqual(checks(path), ["format", "site", "mcp"])
  assert.deepEqual(checks("tests/mcp/smoke.spec.ts"), ["format", "site", "mcpBuild", "build", "smoke"])
  assert.deepEqual(checks("tests/site.ts"), ["format", "site", "mcpBuild", "build", "smoke", "motion", "playgrounds"])
  assert.deepEqual(checks("sodium-mcp/tests/smoke.ts"), ["format", "site", "mcp", "mcpBuild", "build", "smoke"])
  assert.deepEqual(checks("site/app.tsx"), ["format", "site", "mcpBuild", "build", "smoke", "motion", "playgrounds"])
  assert.ok(affectedPlan(["sodium-mcp/tests/unit/pure.test.ts", "site/app.tsx"]).checks.includes("smoke"))
})

test("only MCP implementation or harness changes require standalone smoke fixtures", () => {
  const site = "site/app.tsx"
  const component = "sodium/registry/solid/ui/dialog.tsx"
  assert.equal(affectedPlan([site]).mcpSiteOnly, true)
  assert.equal(affectedPlan([component, "sodium-mcp/tests/unit/pure.test.ts"]).mcpSiteOnly, true)
  for (const path of [
    "sodium-mcp/src/cli.ts",
    "sodium-mcp/tests/harness.ts",
    "tests/mcp/smoke.spec.ts",
    "playwright.config.ts",
  ]) {
    assert.ok(!affectedPlan([site, path]).mcpSiteOnly)
    assert.ok(!affectedPlan([path, site]).mcpSiteOnly)
  }
  assert.ok(!fullPlan.mcpSiteOnly)
})

test("site pages outside the component route run shared page checks instead of every preview", () => {
  const previews = sitePreviewFiles()
  for (const file of [
    "index.html",
    "site/site.css",
    "site/app.tsx",
    "site/playgrounds.tsx",
    "site/pages/component.tsx",
  ])
    assert.ok(previews.has(file), file)
  for (const file of ["site/pages/home.tsx", "site/pages/home.css", "site/pages/brand.tsx", "site/pages/templates.tsx"])
    assert.ok(!previews.has(file), file)
  assert.ok(previews.has("site/pages/home-hero-matrix.ttf"), "fonts referenced from preview CSS")
  for (const file of ["site/pages/home.tsx", "public/brand/mark.svg", "scripts/site-docs.ts"]) {
    const plan = affectedPlan([file])
    assert.deepEqual(plan.components, [], file)
    assert.ok(plan.checks.includes("playgrounds") && plan.checks.includes("motion"), file)
  }
  for (const file of ["site/site.css", "index.html", "scripts/prerender.ts", "tests/site.ts"])
    assert.equal(affectedPlan([file]).components, undefined, file)
  assert.deepEqual(affectedPlan(["site/pages/home.tsx", "sodium/registry/solid/ui/dialog.tsx"]).components, ["dialog"])
  for (const file of [".gitignore", "docs/images/flicker.jpg"])
    assert.deepEqual(affectedPlan([file]).checks, ["format"])
  assert.deepEqual(affectedPlan(["scripts/checks.ts"]).checks, ["format", "runner", "site"])
})

test("variant and playground edits narrow to the components whose entries changed", () => {
  const variants = 'export const VARIANTS = {\n  button: { sizes: "Sizes" },\n  input: { sizes: "Sizes" },\n}\n'
  const variantPlan = (after: string) =>
    affectedPlan(["sodium/registry/variants.ts"], () => registryChanges("variants.ts", variants, after))
  assert.deepEqual(variantPlan(variants.replace('input: { sizes: "Sizes" }', 'input: { sizes: "Size" }')).components, [
    "input",
  ])
  assert.equal(variantPlan("import './x'\n" + variants).components, undefined)
  const playgrounds = "export const playgrounds = {\n  dialog: { a: 1 },\n  select: { a: 1 },\n}\n"
  const pagePlan = (after: string) =>
    affectedPlan(["site/playgrounds.tsx"], () => registryChanges("site/playgrounds.tsx", playgrounds, after))
  assert.deepEqual(pagePlan(playgrounds.replace("select: { a: 1 }", "select: { a: 2 }")).components, ["select"])
  assert.equal(pagePlan(playgrounds.replace("dialog", "missing-component")).components, undefined)
  assert.equal(pagePlan("const helper = 1\n" + playgrounds).components, undefined)
  assert.equal(affectedPlan(["site/playgrounds.tsx"]).components, undefined)
})

test("definition changes narrow by entry, while renames and changes outside entries invalidate the catalog", () => {
  for (const kind of ["controls", "showcases"]) {
    const path = `definitions/${kind}.ts`
    const entry = '{ name: "question-card", title: "Which?" }'
    const before = `export const ${kind} = [{ name: "input", title: "输入" }, ${kind === "controls" ? entry : "freeBlock(" + entry + ")"}]`
    const plan = (after: string) =>
      affectedPlan(["sodium/registry/" + path], () => registryChanges(path, before, after))
    assert.deepEqual(plan(before.replace("Which?", "Where?")).components, ["question-card"])
    assert.equal(plan(before.replace("question-card", "renamed")).components, undefined)
    assert.equal(plan("import './other'\n" + before).components, undefined)
    assert.equal(plan("unrecognized").components, undefined)
  }
  assert.equal(
    affectedPlan(["sodium/registry/react/ui/input.tsx", "sodium/tests/parity/parity.spec.ts"]).components,
    undefined,
  )
})

test("browser tests select whole specs, shared page checks and affected components", () => {
  assert.deepEqual(browserTests(fullPlan), [
    "[parity] › sodium/tests/parity/parity.spec.ts",
    "[mcp] › tests/mcp/smoke.spec.ts",
    "[motion] › tests/motion/motion.spec.ts",
    "[playgrounds] › tests/playgrounds/playgrounds.spec.ts",
  ])
  assert.deepEqual(browserTests(affectedPlan(["sodium/registry/solid/examples/folio-turn.tsx"])), [
    "[parity] › sodium/tests/parity/parity.spec.ts › folio-turn",
    "[mcp] › tests/mcp/smoke.spec.ts › site",
    "[motion] › tests/motion/motion.spec.ts › shared",
    "[motion] › tests/motion/motion.spec.ts › folio-turn",
    "[playgrounds] › tests/playgrounds/playgrounds.spec.ts › shared",
    "[playgrounds] › tests/playgrounds/playgrounds.spec.ts › folio-turn",
  ])
  assert.deepEqual(browserTests(affectedPlan(["site/pages/home.tsx"])), [
    "[mcp] › tests/mcp/smoke.spec.ts › site",
    "[motion] › tests/motion/motion.spec.ts › shared",
    "[playgrounds] › tests/playgrounds/playgrounds.spec.ts › shared",
  ])
  assert.deepEqual(browserTests(affectedPlan(["scripts/checks.ts"])), [])
})

test("shards spread every project's tests evenly and cover each test exactly once", () => {
  const spec = (title: string, project: string) => ({ title, tests: [{ projectName: project }] })
  const files = [
    { file: "a.spec.ts", title: "a.spec.ts", specs: [spec("x", "a"), spec("y", "a")], suites: [] },
    {
      file: "b.spec.ts",
      title: "b.spec.ts",
      suites: [{ file: "b.spec.ts", title: "dialog", specs: [spec("one", "b"), spec("two", "b"), spec("three", "b")] }],
    },
  ]
  const shards = [1, 2].map((index) => shardTests(files, { index, count: 2 }))
  assert.deepEqual(shards, [
    ["[a] › a.spec.ts › x", "[b] › b.spec.ts › dialog › one", "[b] › b.spec.ts › dialog › three"],
    ["[a] › a.spec.ts › y", "[b] › b.spec.ts › dialog › two"],
  ])
  assert.deepEqual(parseShard("2/6"), { index: 2, count: 6 })
  for (const value of ["0/2", "3/2", "1", "a/b"]) assert.throws(() => parseShard(value))
})
