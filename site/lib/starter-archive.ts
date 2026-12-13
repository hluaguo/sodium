import { gunzipSync, strFromU8, strToU8, zipSync } from "fflate"
import { downloadBlob } from "@/lib/sodium-download-text"
import geist from "@fontsource-variable/geist/LICENSE?raw"
import mono from "@fontsource-variable/geist-mono/LICENSE?raw"
import license from "../../LICENSE?raw"
import type { Framework, TokenSystem } from "./catalog"
import type { Starter } from "./starter"
import { primitiveFiles, starterFiles, type StarterSnapshot } from "./starter-project"

async function checksum(bytes: Uint8Array<ArrayBuffer>) {
  if (!crypto.subtle) throw new Error("Use HTTPS or localhost to verify the project source.")
  const digest = await crypto.subtle.digest("SHA-256", bytes)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")
}

async function loadSnapshot(framework: Framework): Promise<StarterSnapshot> {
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

const cache = new Map<Framework, Promise<StarterSnapshot>>()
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

export async function starterContents(starter: Starter) {
  const files = starterFiles(starter, await snapshot(starter.framework), license, location.origin)
  if (!starter.sourceOnly) files.set("public/font-licenses.txt", [geist, mono].join("\n\n"))
  return files
}

export async function downloadStarter(starter: Starter) {
  const name = starter.items.length === 1 ? starter.items[0].replace("/", "-") : "starter"
  const suffix = starter.sourceOnly ? "-source" : ""
  downloadZip(`${name}-${starter.framework}${suffix}`, await starterContents(starter))
}
