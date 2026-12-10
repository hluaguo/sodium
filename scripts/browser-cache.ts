import { execFileSync } from "node:child_process"
import { createHash, randomUUID } from "node:crypto"
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from "node:fs"
import { arch, homedir, platform, release } from "node:os"
import { dirname, join } from "node:path"
import { affectedComponents } from "./component-checks.ts"

export type BrowserSuite = "motion" | "playgrounds"
type Snapshot = { common: string; registry: Record<string, string> }
type Passes = { snapshot: Snapshot; build: string; names: string[]; shared: boolean }

const digest = (data: Buffer | string) => createHash("sha256").update(data).digest("hex")
const cacheDir = "node_modules/.cache/sodium-browser"
const suites = ["motion", "playgrounds"] as const

export function browserInputs(suitesFor: (file: string) => readonly string[]) {
  const paths = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  }).split("\0")
  const chrome = process.env.CHROME_PATH ?? "/usr/bin/chromium"
  const version = execFileSync(chrome, ["--version"], { encoding: "utf8", timeout: 5000 }).trim()
  const env = Object.entries(process.env)
    .filter(([key]) => /^(VITE_|CHROM|PLAYWRIGHT_|LC_|LANG$|TZ$|SITE_URL$|NODE_)/.test(key))
    .sort(([a], [b]) => a.localeCompare(b))
  const launcher = statSync(chrome)
  const flags = join(process.env.XDG_CONFIG_HOME ?? join(homedir(), ".config"), "chromium-flags.conf")
  const runtime = JSON.stringify([
    process.version,
    platform(),
    arch(),
    release(),
    chrome,
    version,
    launcher.size,
    launcher.mtimeMs,
    existsSync(flags) ? digest(readFileSync(flags)) : null,
    digest(readFileSync("node_modules/playwright-core/package.json")),
    env,
  ])
  const common = { motion: createHash("sha256").update(runtime), playgrounds: createHash("sha256").update(runtime) }
  const registry: Record<string, string> = {}
  // Vite may load ignored local env files too.
  for (const path of new Set([...paths, ".env", ".env.local", ".env.production", ".env.production.local"].sort())) {
    if (!path || !existsSync(path)) continue
    const prefix = "sodium/registry/"
    if (path.startsWith(prefix)) registry[path.slice(prefix.length)] = digest(readFileSync(path))
    else {
      const consumers = suitesFor(path)
      const selected = suites.filter((suite) => consumers.includes(suite))
      if (!selected.length) continue
      const input = JSON.stringify([path, digest(readFileSync(path))])
      for (const suite of selected) common[suite].update(input)
    }
  }
  return {
    motion: { common: common.motion.digest("hex"), registry },
    playgrounds: { common: common.playgrounds.digest("hex"), registry },
  }
}

export function buildDigest(dir = "dist") {
  const hash = createHash("sha256")
  const files = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((path) => path.isFile())
    .map((path) => join(path.parentPath, path.name))
    .sort()
  for (const file of files) hash.update(JSON.stringify([file, digest(readFileSync(file))]))
  return hash.digest("hex")
}

export function reusablePasses(snapshot: Snapshot, build: string, previous?: Passes) {
  const empty = { names: [] as string[], shared: false }
  if (!previous || previous.snapshot.common !== snapshot.common) return empty
  const before = previous.snapshot.registry
  const changed = [...new Set([...Object.keys(before), ...Object.keys(snapshot.registry)])].filter(
    (path) => before[path] !== snapshot.registry[path],
  )
  // A different build with identical source inputs may come from the toolchain or generated assets.
  if (!changed.length) return build === previous.build ? { names: previous.names, shared: previous.shared } : empty
  const affected = affectedComponents(changed)
  if (!affected) return empty
  return { names: previous.names.filter((name) => !affected.includes(name)), shared: false }
}

export function browserPasses(suite: BrowserSuite, snapshot: Snapshot, build: string, fresh: boolean) {
  const path = join(cacheDir, suite + ".json")
  let retained = { names: [] as string[], shared: false }
  if (!fresh) {
    try {
      const { checksum, payload } = JSON.parse(readFileSync(path, "utf8"))
      if (digest(payload) === checksum) retained = reusablePasses(snapshot, build, JSON.parse(payload))
    } catch {
      // Missing, corrupt or incompatible entries are cold misses.
    }
  }
  return {
    ...retained,
    save(names: string[], shared: boolean) {
      const payload = JSON.stringify({ snapshot, build, names, shared } satisfies Passes)
      mkdirSync(dirname(path), { recursive: true })
      const temp = path + "." + randomUUID()
      writeFileSync(temp, JSON.stringify({ checksum: digest(payload), payload }))
      renameSync(temp, path)
    },
  }
}
