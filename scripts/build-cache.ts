import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { arch, platform } from "node:os"
import { join } from "node:path"
import { definitionInputs, isKeyed } from "../sodium/scripts/definition-inputs.ts"
import { checkCacheDir, digest, saveJson } from "../sodium/scripts/test-runner.ts"

export function runtimeKey(env: RegExp, ...extra: unknown[]) {
  const vars = Object.entries(process.env)
    .filter(([key]) => env.test(key))
    .sort(([a], [b]) => a.localeCompare(b))
  return JSON.stringify([process.version, platform(), arch(), vars, ...extra])
}

export function cacheFile<T extends object>(name: string, fresh: boolean, dir = checkCacheDir) {
  const path = join(dir, name + ".json")
  let previous: Partial<T> = {}
  if (!fresh) {
    try {
      const data = JSON.parse(readFileSync(path, "utf8"))
      if (data && typeof data === "object") previous = data
    } catch {}
  }
  return { previous, save: (value: Partial<T>) => saveJson(path, value) }
}

function sourcePaths() {
  const paths = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  }).split("\0")
  return [
    ...new Set([
      ...paths,
      ".env",
      ".env.local",
      ".env.production",
      ".env.production.local",
      "node_modules/.pnpm/lock.yaml",
    ]),
  ]
    .filter((path) => path && existsSync(path))
    .sort()
}

export function sourceSnapshot(paths = sourcePaths()) {
  const files = new Map<string, string>()
  const registry: Record<string, string> = {}
  for (const path of paths) {
    const data = readFileSync(path)
    const hash = digest(data)
    files.set(path, hash)
    const prefix = "sodium/registry/"
    if (!path.startsWith(prefix)) continue
    const name = path.slice(prefix.length)
    if (isKeyed(name)) {
      for (const [key, value] of Object.entries(definitionInputs(name, data.toString()))) registry[key] = digest(value)
    } else registry[name] = hash
  }
  return { files, registry }
}

export type Sources = ReturnType<typeof sourceSnapshot>

export function packageInputs({ files, registry }: Sources) {
  const runtime = runtimeKey(/^(NODE_|LC_|LANG$|TZ$|SITE_URL$|TSC_|OXLINT_)/)
  const checks = createHash("sha256").update(runtime)
  const install = createHash("sha256").update(runtime)
  for (const [path, hash] of files) {
    const shared = /^(?:pnpm-|package\.json$|tsconfig|mise\.toml$|\.|patches\/|node_modules\/\.pnpm\/lock.yaml$)/.test(
      path,
    )
    const runner = /^scripts\/(checks|check-runner|build-cache|browser-cache|component-checks)\.ts$/.test(path)
    if (!shared && !runner && !path.startsWith("sodium/")) continue
    const entry = JSON.stringify([path, hash])
    checks.update(entry)
    if (!path.startsWith("sodium/registry/") && !/^sodium\/(?:bench\/|tests\/(?!install\.ts$))/.test(path))
      install.update(entry)
  }
  return { registry: checks.digest("hex"), install: { common: install.digest("hex"), registry } }
}

export function registryCache(inputs: string, fresh: boolean, dir?: string) {
  const file = cacheFile<{ inputs: string }>("registry", fresh, dir)
  return {
    hit: file.previous.inputs === inputs,
    start: () => file.save({}),
    save(current: string) {
      if (current === inputs) file.save({ inputs })
    },
  }
}

export function buildInputs({ files }: Sources) {
  const head = execFileSync("git", ["rev-parse", "HEAD", "--is-shallow-repository"], { encoding: "utf8" })
  const hash = createHash("sha256").update(runtimeKey(/^(VITE_|LC_|LANG$|TZ$|SITE_URL$|NODE_|BROWSERSLIST)/, head))
  for (const [path, hashValue] of files) {
    if (/^(?:tests\/|sodium\/(?:tests|bench)\/|sodium-mcp\/(?:tests|src)\/)/.test(path)) continue
    hash.update(JSON.stringify([path, hashValue]))
  }
  return hash.digest("hex")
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

export function siteBuildCache(inputs: string, fresh: boolean, dist = "dist", dir?: string) {
  const file = cacheFile<{ inputs: string; output: string }>("build", fresh, dir)
  const { previous } = file
  const built = () => existsSync(join(dist, "index.html"))
  const output =
    previous.inputs === inputs && built() && previous.output === buildDigest(dist) ? previous.output : undefined
  return {
    hit: output !== undefined,
    output,
    save(current: string, verified?: string) {
      if (current === inputs && built()) file.save({ inputs, output: verified ?? buildDigest(dist) })
    },
  }
}
