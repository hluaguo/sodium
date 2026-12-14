import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { basename } from "node:path"
import { gunzipSync } from "node:zlib"
import { FRAMEWORKS, type Framework } from "../sodium/registry/contracts.ts"

export const digest = (data: Buffer | string) => createHash("sha256").update(data).digest("hex")

type Archive = {
  schema: 1
  framework: Framework
  items: {
    name: string
    dependencies: string[]
    registryDependencies: string[]
    files: { target: string; content: string }[]
    meta: { hashes: Record<string, string> }
  }[]
}

export function readSnapshot(data: Buffer, revision: string) {
  const payload = gunzipSync(data)
  if (!/^[a-f0-9]{64}$/.test(revision) || digest(payload) !== revision) throw new Error("Registry revision mismatch")
  const snapshot = JSON.parse(payload.toString()) as Archive
  if (snapshot.schema !== 1 || !FRAMEWORKS.includes(snapshot.framework)) throw new Error("Unsupported registry archive")
  for (const item of snapshot.items)
    for (const file of item.files) {
      if (digest(file.content) !== item.meta.hashes[file.target])
        throw new Error(`Invalid fingerprint for ${file.target}`)
    }
  return snapshot
}

export function compareSnapshots(before: Archive, after: Archive, names: string[]) {
  if (before.framework !== after.framework) throw new Error("Choose two snapshots of the same framework")
  function collect(snapshot: Archive) {
    const index = new Map(snapshot.items.map((i) => [i.name, i]))
    const seen = new Set<string>()
    const files = new Map<string, string>()
    const packages = new Set<string>()
    function visit(name: string) {
      if (seen.has(name)) return
      seen.add(name)
      const item = index.get(name)
      if (!item) throw new Error(`Unknown registry item: ${name}`)
      for (const dep of item.registryDependencies) visit(dep)
      for (const dep of item.dependencies) packages.add(dep)
      for (const [target, fingerprint] of Object.entries(item.meta.hashes)) files.set(target, fingerprint)
    }
    for (const name of names.length ? names : index.keys()) visit(name)
    return { files, packages }
  }
  const a = collect(before),
    b = collect(after)
  return {
    added: [...b.files.keys()].filter((f) => !a.files.has(f)),
    changed: [...a.files.keys()].filter((f) => b.files.has(f) && a.files.get(f) !== b.files.get(f)),
    removed: [...a.files.keys()].filter((f) => !b.files.has(f)),
    packagesAdded: [...b.packages].filter((pkg) => !a.packages.has(pkg)),
    packagesRemoved: [...a.packages].filter((pkg) => !b.packages.has(pkg)),
  }
}

if (import.meta.main) {
  const [before, after, ...names] = process.argv.slice(2)
  function load(path: string) {
    const revision = basename(path).match(/-([a-f0-9]{64})\.json\.gzip$/)?.[1]
    if (!revision) throw new Error("Use the original content-addressed snapshot filename")
    return readSnapshot(readFileSync(path), revision)
  }
  if (!before || !after)
    throw new Error("Usage: node scripts/snapshots.ts <before.json.gzip> <after.json.gzip> [item ...]")
  console.log(JSON.stringify(compareSnapshots(load(before), load(after), names), null, 2))
}
