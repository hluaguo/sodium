import { gunzipSync, strFromU8, strToU8, zipSync } from "fflate"
import { downloadBlob } from "@/lib/sodium-download-text"
import license from "../../LICENSE?raw"
import { TOKEN_SYSTEM_INFO, type Framework, type TokenSystem } from "./catalog"
import { primitiveNote } from "../../sodium/registry/primitive-notes.ts"
import type { compileDistribution } from "../../sodium/scripts/distribution.ts"

type RegistrySnapshot = { schema: 1; framework: Framework; items: ReturnType<typeof compileDistribution>["items"] }

async function checksum(bytes: Uint8Array<ArrayBuffer>) {
  if (!crypto.subtle) throw new Error("Use HTTPS or localhost to verify the project source.")
  const digest = await crypto.subtle.digest("SHA-256", bytes)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")
}

async function loadSnapshot(framework: Framework): Promise<RegistrySnapshot> {
  const response = await fetch(`/r/${framework}/index.json`, { cache: "no-cache" })
  if (!response.ok) throw new Error("Could not load the registry index.")
  const { snapshot } = await response.json()
  if (
    !snapshot ||
    !/^[a-f0-9]{64}$/.test(snapshot.revision) ||
    snapshot.path !== `/r/snapshots/${framework}-${snapshot.revision}.json.gzip`
  ) {
    throw new Error("Unexpected registry snapshot.")
  }
  const archive = await fetch(snapshot.path)
  if (!archive.ok) throw new Error("Could not load the registry archive.")
  const compressed = new Uint8Array(await archive.arrayBuffer())
  if ((await checksum(compressed)) !== snapshot.sha256) throw new Error("Registry archive checksum mismatch.")
  const payload = gunzipSync(compressed)
  if ((await checksum(payload)) !== snapshot.revision) throw new Error("Registry revision mismatch.")
  return JSON.parse(strFromU8(payload))
}

const cache = new Map<Framework, Promise<RegistrySnapshot>>()
function snapshot(framework: Framework) {
  const cached = cache.get(framework)
  if (cached) return cached
  const pending = loadSnapshot(framework)
  cache.set(framework, pending)
  pending.catch(() => cache.delete(framework))
  return pending
}

function downloadZip(name: string, files: Map<string, string>) {
  const archive = zipSync(Object.fromEntries(Array.from(files, ([path, text]) => [path, strToU8(text)])), { level: 6 })
  downloadBlob(`sodium-${name}.zip`, new Blob([archive], { type: "application/zip" }))
}

export async function downloadPrimitive(name: string, framework: Framework, tokens: TokenSystem) {
  downloadZip(name, primitiveFiles(name, framework, tokens, await snapshot(framework), license, location.origin))
}

function sourceFiles(snapshot: RegistrySnapshot, framework: Framework, tokens: TokenSystem) {
  if (snapshot.schema !== 1 || snapshot.framework !== framework) throw new Error("Unexpected registry format.")
  const installed = new Set<string>()
  const index = new Map(snapshot.items.map((item) => [item.name, item]))
  const files = new Map<string, string>()
  const dependencies = new Set<string>()
  const install = (name: string) => {
    const key = name === "theme" ? TOKEN_SYSTEM_INFO[tokens].themeItem : name
    if (installed.has(key)) return
    const item = index.get(key)
    if (!item) throw new Error("Missing registry item: " + key)
    installed.add(key)
    for (const dependency of item.registryDependencies) install(dependency)
    for (const spec of item.dependencies) dependencies.add(spec)
    for (const file of item.files) {
      if (!/^src\/(?:[\w-]+\/)*[\w-]+\.(?:tsx?|css)$/.test(file.target)) throw new Error("Unexpected file path.")
      if (files.has(file.target) && files.get(file.target) !== file.content)
        throw new Error("Conflicting source files.")
      files.set(file.target, file.content)
    }
  }
  return { files, dependencies, index, install }
}

function primitiveFiles(
  name: string,
  framework: Framework,
  tokens: TokenSystem,
  snapshot: RegistrySnapshot,
  license: string,
  origin: string,
) {
  const { files, dependencies, index, install } = sourceFiles(snapshot, framework, tokens)
  const item = index.get(name)
  if (item?.meta.layer !== "primitive" || !item.demos) throw new Error("Primitive unavailable. Reload and try again.")
  const example = item.demos.example
  install(name)
  for (const dependency of example.dependencies) install(dependency)
  const stylesheet = TOKEN_SYSTEM_INFO[tokens].stylesheet
  const note = primitiveNote(name)
  files.set("src/example.ts", example.code.replaceAll('"@/lib/', '"./lib/'))
  files.set("LICENSE", license)
  files.set(
    "README.md",
    [
      "# " + item.title,
      "",
      item.description,
      "",
      "Copy the files in `src/lib/` into your app. Keep their relative paths. The same TypeScript works with React and Solid.",
      "",
      ...(dependencies.size
        ? ["Install any missing dependencies.", "", "```sh", "npm install " + [...dependencies].join(" "), "```", ""]
        : []),
      ...(files.has(stylesheet)
        ? [
            `Use \`${stylesheet}\` as your ${TOKEN_SYSTEM_INFO[tokens].label} theme entry if you do not already have one.`,
            "",
          ]
        : []),
      "See `src/example.ts` for usage.",
      "",
      ...(note ? [note, ""] : []),
      `[View documentation](${origin}${item.meta.resources.page})`,
      "",
    ].join("\n"),
  )
  return files
}
