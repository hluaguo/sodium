import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync, readFileSync, statSync } from "node:fs"
import { homedir, release } from "node:os"
import { join } from "node:path"
import { digest } from "../sodium/scripts/test-runner.ts"
import { findChrome } from "../sodium-mcp/src/browser/launch.ts"
import { buildDigest, cacheFile, runtimeKey, type Sources } from "./build-cache.ts"
import { affectedComponents } from "./component-checks.ts"

export type BrowserSuite = "motion" | "playgrounds" | "parity"
type Snapshot = { common: string; registry: Record<string, string> }
type Passes = { snapshot: Snapshot; build: string; names: string[]; shared: boolean }

const suites = ["motion", "playgrounds", "parity"] as const

function browserRuntime(chrome: string) {
  const version = execFileSync(chrome, ["--version"], { encoding: "utf8", timeout: 5000 }).trim()
  const launcher = statSync(chrome)
  const flags = join(process.env.XDG_CONFIG_HOME ?? join(homedir(), ".config"), "chromium-flags.conf")
  return runtimeKey(
    /^(VITE_|CHROM|PLAYWRIGHT_|LC_|LANG$|TZ$|SITE_URL$|NODE_)/,
    release(),
    chrome,
    version,
    launcher.size,
    launcher.mtimeMs,
    existsSync(flags) ? digest(readFileSync(flags)) : null,
    digest(readFileSync("node_modules/playwright-core/package.json")),
  )
}

export function browserInputs({ files, registry }: Sources, suitesFor: (file: string) => readonly string[]) {
  const runtime = browserRuntime(findChrome())
  const common = {
    parity: createHash("sha256").update(runtime),
    motion: createHash("sha256").update(runtime),
    playgrounds: createHash("sha256").update(runtime),
  }
  for (const [path, hash] of files) {
    if (path.startsWith("sodium/registry/")) continue
    const consumers = suitesFor(path)
    const selected = suites.filter((suite) => consumers.includes(suite))
    if (!selected.length) continue
    const input = JSON.stringify([path, hash])
    for (const suite of selected) common[suite].update(input)
  }
  return {
    parity: { common: common.parity.digest("hex"), registry },
    motion: { common: common.motion.digest("hex"), registry },
    playgrounds: { common: common.playgrounds.digest("hex"), registry },
  }
}

export function reusablePasses(snapshot: Snapshot, build: string, previous?: Passes) {
  const empty = { names: [] as string[], shared: false }
  if (!previous || previous.snapshot.common !== snapshot.common) return empty
  const before = previous.snapshot.registry
  const changed = [...new Set([...Object.keys(before), ...Object.keys(snapshot.registry)])].filter(
    (path) => before[path] !== snapshot.registry[path],
  )
  if (!changed.length) return build === previous.build ? { names: previous.names, shared: previous.shared } : empty
  const affected = affectedComponents(changed)
  if (!affected) return empty
  return { names: previous.names.filter((name) => !affected.includes(name)), shared: false }
}

export function componentPasses(
  suite: BrowserSuite | "install",
  snapshot: Snapshot,
  build: string,
  fresh: boolean,
  dir?: string,
) {
  const file = cacheFile<Passes>(suite, fresh, dir)
  let retained = { names: [] as string[], shared: false }
  try {
    if (file.previous.snapshot) retained = reusablePasses(snapshot, build, file.previous as Passes)
  } catch {}
  const save = (names: string[], shared: boolean) => file.save({ snapshot, build, names, shared })
  return { ...retained, start: () => save(retained.names, retained.shared), save }
}

export function smokeInputs({ files: hashes }: Sources, build: string) {
  const files = [
    "pnpm-lock.yaml",
    "node_modules/.pnpm/lock.yaml",
    "sodium-mcp/package.json",
    "sodium-mcp/tests/harness.ts",
    "sodium-mcp/tests/smoke.ts",
    "tests/mcp/smoke.spec.ts",
    "playwright.config.ts",
    "tests/site.ts",
    "sodium/scripts/test-runner.ts",
  ]
  const hash = (paths: string[]) => paths.map((path) => hashes.get(path))
  const fixtures = digest(JSON.stringify([browserRuntime(findChrome()), buildDigest("sodium-mcp/dist"), hash(files)]))
  const site = digest(
    JSON.stringify([build, hash(["vite.config.ts", "scripts/snapshots.ts", "sodium/registry/contracts.ts"])]),
  )
  return { fixtures, site }
}

export function smokeCache(inputs: ReturnType<typeof smokeInputs>, fresh: boolean, dir?: string, siteOnly = false) {
  const file = cacheFile<{ fixtures: string; site: string }>("smoke", fresh, dir)
  const site = digest(JSON.stringify([inputs.fixtures, inputs.site]))
  const fixturesPassed = file.previous.fixtures === inputs.fixtures
  const sitePassed = file.previous.site === site
  const needFixtures = fresh || !siteOnly
  const run = needFixtures && !fixturesPassed ? "all" : sitePassed ? "none" : "site"
  return {
    run,
    total: needFixtures ? 2 : 1,
    start() {
      file.save(fixturesPassed ? { fixtures: inputs.fixtures } : {})
    },
    save(current: typeof inputs) {
      if (current.fixtures === inputs.fixtures && current.site === inputs.site)
        file.save({ fixtures: fixturesPassed || run === "all" ? inputs.fixtures : undefined, site })
    },
  }
}
