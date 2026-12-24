import { createHash } from "node:crypto"
import { existsSync } from "node:fs"
import { mkdir, mkdtemp, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises"
import { homedir } from "node:os"
import { dirname, join } from "node:path"
import { errorMessage } from "./util/errors.ts"

type File = { url: string; sha256: string }
type Index = { format: number; source: File; media: Record<string, File> }

const FRESH_MS = 10 * 60 * 1000
const STALE_MS = 24 * 60 * 60 * 1000

function cacheFolder(base: string) {
  const cache =
    process.env.XDG_CACHE_HOME ??
    (process.platform === "win32" && process.env.LOCALAPPDATA ? process.env.LOCALAPPDATA : join(homedir(), ".cache"))
  return join(cache, "sodium-frames", new URL(base).host.replace(":", "-"))
}

const failed = (cause: unknown) =>
  new Error(
    `Could not download Sodium Frames: ${errorMessage(cause)}. Check your connection, or set SODIUM_FRAMES_DIR to a local kit.`,
    { cause },
  )

async function download(url: string, timeout: number) {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeout) }).catch((cause: unknown) => {
    throw new Error(`${url} did not answer`, { cause })
  })
  if (!response.ok) throw new Error(`${url} returned ${response.status}`)
  return Buffer.from(await response.arrayBuffer())
}

async function latest(base: string, folder: string) {
  const saved = join(folder, "index.json")
  const age = await stat(saved).then(
    (file) => Date.now() - file.mtimeMs,
    () => undefined,
  )
  if (age !== undefined && age < FRESH_MS) return readFile(saved)
  try {
    const bytes = await download(`${base}/frames/cli/index.json`, age === undefined ? 30_000 : 4000)
    parse(bytes)
    await mkdir(folder, { recursive: true })
    await replace(saved, bytes)
    return bytes
  } catch (error) {
    if (age === undefined) throw failed(error)
    console.error("Could not check for new Frames. Using the saved kit.")
    return readFile(saved)
  }
}

function parse(bytes: Buffer): Index {
  const index = JSON.parse(bytes.toString()) as Index
  if (index.format !== 1) throw new Error("this kit needs a newer CLI. Run npx sodium-mcp@latest frames")
  return index
}

async function replace(path: string, bytes: Buffer) {
  const folder = await mkdtemp(join(dirname(path), "partial-"))
  await writeFile(join(folder, "file"), bytes)
  await rename(join(folder, "file"), path)
  await rm(folder, { recursive: true })
}

async function removeOld(folder: string, keep: string) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === keep) continue
    const path = join(folder, entry.name)
    if (Date.now() - (await stat(path)).mtimeMs > STALE_MS) await rm(path, { recursive: true, force: true })
  }
}

export async function installKit(base: string) {
  const folder = cacheFolder(base)
  const bytes = await latest(base, folder)
  const index = parse(bytes)
  const version = createHash("sha256").update(bytes).digest("hex").slice(0, 16)
  const kit = join(folder, version)
  if (existsSync(kit)) return kit

  console.error("Downloading Sodium Frames")
  const source = await download(base + index.source.url, 60_000).catch((cause: unknown) => {
    throw failed(cause)
  })
  if (createHash("sha256").update(source).digest("hex") !== index.source.sha256)
    throw new Error("The Sodium Frames download is damaged. Run the command again.")
  const partial = await mkdtemp(join(folder, "partial-"))
  const files = Object.entries(JSON.parse(source.toString()) as Record<string, string>)
  for (const [path, text] of [...files, ["download.json", JSON.stringify({ base, media: index.media })]]) {
    const file = join(partial, path)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, text)
  }
  try {
    await rename(partial, kit)
  } catch (error) {
    await rm(partial, { recursive: true, force: true })
    if (!existsSync(kit)) throw error
  }
  await removeOld(folder, version)
  return kit
}
