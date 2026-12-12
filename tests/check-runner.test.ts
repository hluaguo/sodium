import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { packageInputs, registryCache, siteBuildCache, sourceSnapshot } from "../scripts/build-cache.ts"
import { componentPasses, smokeCache } from "../scripts/browser-cache.ts"
import { schedule } from "../scripts/check-runner.ts"
import { checkGraph, fullPlan, affectedPlan, parseShard, shardChecks, shardNames } from "../scripts/checks.ts"
import { registryChanges } from "../scripts/component-checks.ts"
import { jobLimit, slowestFirst } from "../sodium/scripts/test-runner.ts"
import { parityEntries } from "../sodium/tests/parity/build.ts"

function gate() {
  let resolve!: () => void
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { resolve, promise }
}

test("local checks wait only for the outputs they consume", () => {
  const needs = Object.fromEntries(checkGraph(fullPlan.checks).map(({ id, needs }) => [id, needs]))
  assert.deepEqual(needs.install, ["distribution"])
  assert.deepEqual(needs.smoke, ["build", "mcpBuild", "mcp"])
  assert.deepEqual(needs.parity, [])
  assert.deepEqual(needs.playgrounds, ["build"])
  assert.deepEqual(needs.motion, ["build"])
  assert.equal(jobLimit("1"), 1)
  assert.throws(() => jobLimit("0"))
  assert.throws(() => jobLimit("1.2"))
})

test("the pool starts dependents while unrelated work runs and respects its limit", async () => {
  const slow = gate()
  const started: string[] = []
  const jobs = checkGraph(["site", "install", "parity"])
  await schedule(
    jobs,
    2,
    async ({ id }) => {
      started.push(id)
      if (id === "site") await slow.promise
      if (id === "install") assert.deepEqual(started, ["distribution", "site", "install"])
      if (id === "install") slow.resolve()
    },
    () => assert.fail("unexpected cancellation"),
  )
  assert.deepEqual(started, ["distribution", "site", "install", "parity"])
})

test("failure cancels active jobs and prevents queued checks from launching", async () => {
  const running = gate()
  const started: string[] = []
  await assert.rejects(
    schedule(
      checkGraph(["registry", "site", "parity", "install"]),
      2,
      async ({ id }) => {
        started.push(id)
        if (id === "distribution") throw new Error("test failure")
        await running.promise
      },
      () => running.resolve(),
    ),
    /test failure/,
  )
  assert.deepEqual(started, ["distribution", "site"])
  await assert.rejects(
    schedule(
      [{ id: "a", needs: ["a"] }],
      1,
      async () => {},
      () => {},
    ),
    /Unresolved/,
  )
})

test("production reuse requires a successful, unchanged build and intact output", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "sodium-build-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const output = join(dir, "dist")
  const cache = (inputs = "source", fresh = false) => siteBuildCache(inputs, fresh, output, dir)
  assert.equal(cache().hit, false)
  mkdirSync(output)
  writeFileSync(join(output, "index.html"), "html")
  cache().save("edited during build")
  assert.equal(cache().hit, false)
  cache().save("source")
  assert.equal(cache().hit, true)
  assert.equal(cache("source", true).hit, false)
  assert.equal(cache("changed").hit, false)
  writeFileSync(join(output, "index.html"), "other")
  assert.equal(cache().hit, false)
  rmSync(output, { recursive: true })
  assert.equal(cache().hit, false)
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
  assert.equal(affectedPlan(["sodium/registry/react/ui/input.tsx", "sodium/tests/parity/run.ts"]).components, undefined)
})

test("parity builds only selected examples and conditionally includes update fixtures", () => {
  for (const fw of ["solid", "react"] as const) {
    const entries = parityEntries(fw, ["input", "button/sizes"])
    assert.equal(entries.length, 2)
    assert.ok(entries[0].path.endsWith(`/${fw}/examples/input.tsx`))
    assert.ok(entries[1].path.endsWith(`/${fw}/variants/button/sizes.tsx`))
    assert.deepEqual(
      parityEntries(fw, ["local-time", "question-card"]).map((item) => item.name),
      ["local-time", "question-card", "updates"],
    )
  }
})

test("slow cases run first while unseen and tied cases keep their original order", () => {
  const items = ["new", "quick", "slow", "other", "equal"]
  assert.deepEqual(
    slowestFirst(items, (name) => name, { slow: 400, quick: 10, equal: 10 }),
    ["slow", "quick", "equal", "new", "other"],
  )
  assert.deepEqual(
    slowestFirst(items, (name) => name, {}),
    items,
  )
})

test("MCP reuses fixture checks independently of the site and only stores stable successes", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "sodium-smoke-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const inputs = { fixtures: "server, tests and browser", site: "production build" }
  const changedSite = { ...inputs, site: "new site" }
  const changedMcp = { ...inputs, fixtures: "new server" }
  const cache = (keys = inputs, fresh = false) => smokeCache(keys, fresh, dir)
  assert.equal(cache().run, "all")
  cache().save(changedMcp)
  assert.equal(cache().run, "all")
  cache().save(inputs)
  assert.equal(cache().run, "none")
  assert.equal(cache(changedSite).run, "site")
  assert.equal(cache(changedMcp).run, "all")
  assert.equal(cache(inputs, true).run, "all")
  cache(inputs, true).start()
  assert.equal(cache().run, "all")
  cache().save(inputs)
  cache(changedSite).start()
  assert.equal(cache(changedSite).run, "site")
  cache(changedSite).save(inputs)
  assert.equal(cache(changedSite).run, "site")
  cache(changedSite).save(changedSite)
  assert.equal(cache(changedSite).run, "none")
  writeFileSync(join(dir, "smoke.json"), "broken")
  assert.equal(cache().run, "all")
})

test("a cold site-only MCP run never claims credit for standalone fixtures", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "sodium-site-only-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const inputs = { fixtures: "server", site: "dist" }
  const cache = (siteOnly: boolean, fresh = false) => smokeCache(inputs, fresh, dir, siteOnly)
  assert.equal(cache(true).run, "site")
  cache(true).start()
  cache(true).save(inputs)
  assert.equal(cache(true).run, "none")
  assert.equal(cache(false).run, "all")
  assert.equal(cache(true, true).run, "all")
  assert.equal(smokeCache({ ...inputs, fixtures: "new server" }, false, dir, true).run, "site")
})

test("registry, consumer and site jobs share a single registry build", () => {
  const jobs = checkGraph(["registry", "install", "build"])
  assert.equal(jobs.filter(({ id }) => id === "distribution").length, 1)
  for (const id of ["registry", "install", "build"])
    assert.deepEqual(jobs.find((job) => job.id === id)?.needs, ["distribution"])
  assert.ok(!checkGraph(["format", "site"]).some(({ id }) => id === "distribution"))
})

test("cached registry lint and tests require a stable successful run and matching tools", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "sodium-registry-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const key = (file: string) => packageInputs({ files: new Map([[file, "edited"]]), registry: {} }).registry
  const original = key("site/app.tsx")
  const cache = (inputs = original, fresh = false) => registryCache(inputs, fresh, dir)
  assert.equal(cache().hit, false)
  cache().save("changed during run")
  assert.equal(cache().hit, false)
  cache().save(original)
  assert.equal(cache().hit, true)
  assert.equal(cache(key("README.md")).hit, true)
  for (const file of [
    "sodium/registry/solid/ui/dialog.tsx",
    "sodium/tests/house-rules.test.ts",
    "sodium/.oxlintrc.json",
    "pnpm-lock.yaml",
    "node_modules/.pnpm/lock.yaml",
  ]) {
    assert.equal(cache(key(file)).hit, false, file)
  }
  assert.equal(cache(original, true).hit, false)
  cache(original, true).start()
  assert.equal(cache().hit, false)
  writeFileSync(join(dir, "registry.json"), "broken")
  assert.equal(cache().hit, false)
})

test("consumer passes track individual examples, transitive imports and compiler inputs", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "sodium-consumer-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const source = sourceSnapshot(["sodium/registry/shared/ui/button.css", "sodium/registry/solid/examples/input.tsx"])
  const cache = (input = source, fresh = false) =>
    componentPasses("install", packageInputs(input).install, "install", fresh, dir)
  const names = ["button", "folio-turn", "input", "checkbox"]
  assert.deepEqual(cache().names, [])
  cache().save(names, true)
  assert.deepEqual(cache().names, names)
  assert.deepEqual(cache(source, true).names, [])
  const change = (file: string) => cache({ ...source, registry: { ...source.registry, [file]: "edited" } }).names
  assert.deepEqual(change("solid/examples/input.tsx"), ["button", "folio-turn", "checkbox"])
  assert.ok(!change("shared/ui/button.css").includes("folio-turn"))
  assert.deepEqual(change("unknown.ts"), [])
  for (const file of [
    "sodium/tests/install.ts",
    "sodium/tsconfig.base.json",
    "sodium/scripts/distribution.ts",
    "pnpm-lock.yaml",
  ]) {
    assert.deepEqual(cache({ ...source, files: new Map([...source.files, [file, "edited"]]) }).names, [], file)
  }
  writeFileSync(join(dir, "install.json"), "broken")
  assert.deepEqual(cache().names, [])
})

test("shards split components exactly once and keep shared, static and MCP work on one shard each", () => {
  const all = shardNames(undefined, { index: 1, count: 1 })
  const parts = [1, 2, 3, 4].map((index) => shardNames(undefined, { index, count: 4 }))
  assert.deepEqual(parts.flat().sort(), [...all].sort())
  assert.ok(parts.every((part) => part.length >= Math.floor(all.length / 4)))
  assert.deepEqual(shardNames(["dialog"], { index: 2, count: 4 }), [])
  const plan = (index: number) => shardChecks(fullPlan.checks, { index, count: 4 })
  assert.deepEqual(plan(1), [
    "format",
    "runner",
    "site",
    "registry",
    "mcp",
    "install",
    "build",
    "parity",
    "motion",
    "playgrounds",
  ])
  assert.deepEqual(plan(2), ["install", "build", "parity", "motion", "playgrounds"])
  assert.deepEqual(plan(4), ["mcpBuild", "install", "build", "parity", "smoke", "motion", "playgrounds"])
  assert.deepEqual(shardChecks(["format", "build"], { index: 3, count: 4 }), [])
  assert.deepEqual(shardChecks(fullPlan.checks, { index: 1, count: 1 }), fullPlan.checks)
  assert.deepEqual(parseShard("2/4"), { index: 2, count: 4 })
  for (const value of ["0/4", "5/4", "1", "a/b", undefined]) assert.throws(() => parseShard(value))
})
