import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { cpSync, globSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { delimiter, join } from "node:path"
import { test, type TestContext } from "node:test"
import { parse } from "yaml"
import { setupMode, verifiedBase } from "../scripts/ci.ts"
import { changeSet, formatWorkspaces } from "../scripts/changes.ts"
import { affectedPlan, fullPlan, taskNames } from "../scripts/checks.ts"
import { browserCases, parseShard, shardCount, splitTests } from "../scripts/browser-tests.ts"
import { registryChanges, sitePreviewFiles } from "../scripts/component-checks.ts"
import { runtimeKey } from "../scripts/runtime.ts"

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
  for (const file of ["pnpm-lock.yaml", "sodium-mcp/package.json", "sodium/tests/adapter/new.spec.ts", "new-tool.ts"])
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

function checkout(t: TestContext) {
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
  const commit = () => git("rev-parse", "HEAD").toString().trim()
  return { cwd, git, write, commit }
}

test(
  "the Linux formatter cache runs the workspace scripts without a full installation",
  { skip: process.platform !== "linux" },
  (t) => {
    const { cwd, git, write, commit } = checkout(t)
    const copy = (path: string) => cpSync(path, join(cwd, path), { recursive: true, verbatimSymlinks: true })
    for (const file of [".gitignore", "scripts/ci.ts", "scripts/changes.ts", "scripts/runtime.ts"]) copy(file)
    for (const dir of formatWorkspaces) {
      copy(join(dir, "package.json"))
      copy(join(dir, ".oxfmtrc.json"))
    }
    git("add", ".")
    git("commit", "-m", "base")
    const env = {
      GREEN_COMMITS: commit(),
      PATH: process.env.PATH?.split(delimiter)
        .filter((part) => !part.includes("node_modules"))
        .join(delimiter),
    }
    const run = (...args: string[]) =>
      execFileSync(process.execPath, args, { cwd, env, encoding: "utf8", stdio: "pipe" })
    assert.match(run("--run", "check:ci"), /No changes/)
    write("README.md", "# Docs\n")
    assert.match(run("scripts/ci.ts", "--setup"), /mode=format/)
    const setup = parse(readFileSync(".github/actions/setup/action.yml", "utf8"))
    const step = (id: string) => setup.runs.steps.find((item: { id: string }) => item.id === id)
    const output = join(cwd, ".git", "cache-keys")
    execFileSync("bash", ["-e", "-c", step("key").run], {
      cwd,
      env: { ...env, GITHUB_OUTPUT: output, MANIFEST_HASH: "frozen" },
    })
    assert.equal(readFileSync(output, "utf8"), `runtime=${runtimeKey()}\ndeps=${runtimeKey()}-frozen\n`)
    const format = step("format")
    for (const cached of globSync(format.with.path.trim().split("\n"))) copy(cached)
    assert.match(run("--run", "check:ci"), /shards=\[\]/)
    write("sodium-mcp/AGENTS.md", "#    Unformatted\n")
    assert.throws(
      () => run("--run", "check:ci"),
      (error: { stdout: string }) => error.stdout.includes("AGENTS.md"),
    )
  },
)

test("Git selection covers branch commits, both sides of renames, working edits and non-ignored new paths", (t) => {
  const { cwd, git, write, commit } = checkout(t)
  write("old.ts", "original")
  write("edited.ts", "original")
  write(".gitignore", "ignored\n")
  git("add", ".")
  git("commit", "-m", "base")
  const base = commit()
  git("switch", "-c", "work")
  write("committed.ts", "committed")
  git("add", "committed.ts")
  git("commit", "-m", "branch change")
  const work = commit()
  git("switch", "base")
  write("upstream.ts", "base only")
  git("add", "upstream.ts")
  git("commit", "-m", "upstream change")
  const upstream = commit()
  git("switch", "work")
  assert.equal(verifiedBase([], undefined, cwd), undefined)
  assert.equal(verifiedBase(["bad", "0".repeat(40), upstream, base], undefined, cwd), base)
  assert.equal(verifiedBase([upstream], base, cwd), base)
  assert.equal(verifiedBase([work], upstream, cwd), undefined)
  assert.equal(verifiedBase([base], work, cwd), work)
  assert.equal(verifiedBase([work, base], base, cwd), work)
  assert.equal(setupMode(undefined, cwd), "workspace")
  assert.equal(setupMode(work, cwd), "skip")
  write("README.md", "docs")
  assert.equal(setupMode(work, cwd), "format")
  assert.equal(setupMode(base, cwd), "workspace", "an earlier unverified code commit still requires dependencies")
  write("edited.ts", "also changed")
  assert.equal(setupMode(work, cwd), "workspace")
  rmSync(join(cwd, "README.md"))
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
  const dialog = "sodium/registry/solid/ui/dialog.tsx"
  const affected = affectedPlan([dialog]).components
  assert.ok(affected?.includes("dialog") && affected.includes("data-explorer"))
  assert.deepEqual(affectedPlan(["site/pages/home.tsx", dialog]).components, affected)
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
    const before = `export const ${kind} = [{ name: "input", title: "输入" }, ${kind === "controls" ? entry : "showcase(" + entry + ")"}]`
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

test("the task graph shares one registry and omits unneeded builds", () => {
  const tasks = (file: string) => taskNames(affectedPlan([file]), ["static", "browser"])
  assert.deepEqual(tasks("README.md"), ["//#format:check", "sodium#format:check", "sodium-mcp#format:check"])
  assert.ok(!tasks("scripts/checks.ts").includes("//#test:browser"))
  assert.ok(!tasks("sodium-mcp/README.md").includes("//#test:browser"))
  assert.ok(tasks("sodium-mcp/README.md").includes("//#build:site"))
  assert.ok(!tasks("sodium/tests/parity/serve.ts").includes("//#build:site"))
  assert.ok(!tasks("tests/motion/motion.spec.ts").includes("sodium-mcp#build"))
  const all = taskNames(fullPlan, ["static", "browser"])
  assert.equal(all.filter((task) => task === "//#build:registry").length, 1)
  for (const stage of ["static", "browser"] as const) {
    const selected = taskNames(fullPlan, [stage])
    assert.equal(selected.includes("//#test:browser"), stage === "browser")
    assert.equal(selected.includes("sodium#test:install:built"), stage === "static")
    assert.ok(selected.includes("//#build:registry"))
  }
})

test("CI runners share caches within a Node major", () => {
  assert.equal(runtimeKey("26.13.1"), runtimeKey("26.15.0"))
  assert.notEqual(runtimeKey("26.15.0"), runtimeKey("27.0.0"))
})

test("deployment uses only the history-aware production builds", { skip: process.platform !== "linux" }, (t) => {
  const { cwd, git } = checkout(t)
  git("commit", "--allow-empty", "-m", "base")
  writeFileSync(
    join(cwd, "turbo"),
    `#!/usr/bin/env node
console.log(JSON.stringify({ args: process.argv.slice(2), history: process.env.SODIUM_SITE_HISTORY, runtime: process.env.SODIUM_RUNTIME }))
`,
    { mode: 0o755 },
  )
  const result = execFileSync(process.execPath, [join(process.cwd(), "scripts/ci.ts"), "--deploy"], {
    cwd,
    env: { PATH: cwd + delimiter + process.env.PATH, GITHUB_EVENT_NAME: "push" },
    encoding: "utf8",
  })
  const { args, history, runtime } = JSON.parse(result)
  assert.deepEqual(
    args.filter((arg: string) => arg.includes("#")),
    ["//#build:registry", "//#build:site"],
  )
  assert.match(history, /^[0-9a-f]{64}$/)
  assert.equal(runtime, runtimeKey())
  assert.ok(!args.includes("--force"))
})

const suite = (projectName: string, groups: string[], file = projectName + ".spec.ts") => ({
  file,
  title: file,
  suites: groups.map((title) => ({ file, title, specs: [{ title: "demo", tests: [{ projectName }] }] })),
})
const files = [
  suite("parity", ["folio-turn", "input"]),
  suite("mcp", ["site", "fixtures"]),
  suite("motion", ["shared", "folio-turn"]),
  suite("playgrounds", ["shared", "folio-turn", "input"]),
]

test("Playwright discovery covers new files, shared groups and additional frameworks by default", () => {
  const select = (file: string) => browserCases(files, affectedPlan([file])).map((item) => item.title)
  assert.equal(browserCases(files, fullPlan).length, 9)
  assert.deepEqual(select("sodium/registry/solid/examples/folio-turn.tsx"), [
    "[parity] › parity.spec.ts › folio-turn › demo",
    "[mcp] › mcp.spec.ts › site › demo",
    "[motion] › motion.spec.ts › shared › demo",
    "[motion] › motion.spec.ts › folio-turn › demo",
    "[playgrounds] › playgrounds.spec.ts › shared › demo",
    "[playgrounds] › playgrounds.spec.ts › folio-turn › demo",
  ])
  assert.deepEqual(select("site/pages/home.tsx"), [
    "[mcp] › mcp.spec.ts › site › demo",
    "[motion] › motion.spec.ts › shared › demo",
    "[playgrounds] › playgrounds.spec.ts › shared › demo",
  ])
  assert.deepEqual(select("scripts/checks.ts"), [])
  const expanded = [...files, suite("playgrounds", ["navigation"], "new.spec.ts"), suite("new-adapter", ["input"])]
  const tests = browserCases(expanded, affectedPlan(["site/pages/home.tsx"]))
  assert.deepEqual(
    tests.slice(-2).map((item) => item.title),
    ["[playgrounds] › new.spec.ts › navigation › demo", "[new-adapter] › new-adapter.spec.ts › input › demo"],
  )
  assert.throws(() => browserCases(files.slice(1), fullPlan), /No tests selected for parity/)
  for (const check of ["playgrounds", "parity"] as const)
    assert.throws(
      () => browserCases(files, { checks: [check], components: ["dialog", "input"] }),
      new RegExp(`Missing ${check} tests for dialog`),
    )
  assert.throws(() => browserCases([...files, files[0]], fullPlan), /Duplicate/)
})

test("weighted shards bound fan-out, split expensive tests and cover every case exactly once", () => {
  const cases = browserCases(files, fullPlan)
  assert.equal(shardCount([]), 0)
  assert.equal(shardCount(cases), 1)
  assert.equal(shardCount(Array(327).fill({ seconds: 0.7 })), 1)
  assert.equal(shardCount(Array(43).fill({ seconds: 10 })), 2)
  assert.equal(shardCount(Array(72).fill({ seconds: 10 })), 4)
  assert.equal(shardCount(Array(200).fill({ seconds: 12 })), 4)
  const shards = splitTests(cases, 2)
  assert.deepEqual(shards.flat().sort(), cases.map((item) => item.title).sort())
  for (const shard of shards) assert.equal(shard.filter((name) => name.startsWith("[mcp]")).length, 1)
  assert.deepEqual(shards, splitTests(cases, 2))
  assert.throws(() => splitTests(cases, cases.length + 1))
  assert.deepEqual(parseShard("2/6"), { index: 2, count: 6 })
  for (const value of ["0/2", "3/2", "1", "a/b", "2/3/4", "1/9007199254740992"]) assert.throws(() => parseShard(value))
})
