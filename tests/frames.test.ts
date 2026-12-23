import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs"
import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { promisify } from "node:util"
import { test } from "node:test"
import { collections } from "../frames/kit/collections.ts"
import { featured, registry } from "../frames/kit/registry.ts"
import { backbone } from "../frames/kit/shared/backbone.ts"
import { faces } from "../frames/kit/shared/fonts.ts"
import { folders } from "../frames/kit/shared/layers.ts"
import { download } from "../frames/kit/scripts/release.mjs"
import { installKit } from "../sodium-mcp/src/frames-kit.ts"
import type { Motion } from "../frames/kit/shared/frame.ts"

const kit = new URL("../frames/kit/", import.meta.url)
const parts: Record<string, Motion> = {}
for (const folder of folders)
  for (const file of readdirSync(new URL(folder + "/", kit)).filter((name) => name.endsWith(".ts"))) {
    const path = `kit/${folder}/${file}`
    try {
      const piece = (await import(new URL(`${folder}/${file}`, kit).href)) as { default: Motion }
      parts[path] = piece.default
    } catch (cause) {
      throw new Error(`${path} must load in Node. Create Path2D, canvas and image objects inside draw.`, { cause })
    }
  }
const catalog = registry(parts)
const ids = new Set(catalog.map((entry) => entry.id))

test("collections, featured pieces and films only name pieces in the kit", () => {
  const named = [
    ...featured.map((id) => ["registry.ts featured", id]),
    ...collections.flatMap((item) => [
      ...item.pieces.map((id) => [item.id + " pieces", id]),
      ...item.directions.map((direction) => [item.id + " / " + direction.style, direction.piece]),
    ]),
    ...catalog.flatMap((entry) => (entry.destination ? [[entry.id + " destination", entry.destination.id]] : [])),
    ...readdirSync(new URL("films/", kit))
      .filter((file) => file.endsWith(".json"))
      .flatMap((file) =>
        Array.from(readFileSync(new URL("films/" + file, kit), "utf8").matchAll(/"use": "([a-z][^"]*)"/g), (match) => [
          file,
          match[1],
        ]),
      ),
  ]
  assert.deepEqual(
    named.filter(([, id]) => !ids.has(id)),
    [],
    "Point these at a piece that still exists.",
  )
})

test("no two pieces share a display name", () => {
  const seen = new Map<string, string>()
  for (const { id, name } of catalog) {
    const other = seen.get(name)
    assert.ok(!other, `${id} and ${other} are both called ${name}. Rename one.`)
    seen.set(name, id)
  }
})

test("every poster has a still for the site", () => {
  const list = (path: string) => readdirSync(new URL(path, import.meta.url)).filter((name) => name.endsWith(".webp"))
  const stills = new Set(list("../site/stills/frames/"))
  assert.deepEqual(
    list("../frames/kit/library/posters/").filter((name) => !stills.has(name)),
    [],
    "Run scripts/stills.mjs to make the small copies the library and component pages show.",
  )
})

test("every artwork folder is loaded by a piece, a film or shared code", () => {
  const read = (folder: string) =>
    readdirSync(new URL(folder, kit))
      .filter((file) => /\.(ts|json)$/.test(file))
      .map((file) => readFileSync(new URL(folder + file, kit), "utf8"))
  const sources = [...folders, "shared", "films", "library"].flatMap((folder) => read(folder + "/")).join("\n")
  const orphans = readdirSync(new URL("assets/", kit), { withFileTypes: true })
    .filter((item) => item.isDirectory() && !sources.includes("assets/" + item.name + "/"))
    .map((item) => item.name)
  assert.deepEqual(orphans, [], "Delete artwork that nothing loads.")
})

test("every piece with action marks opens in the timing editor", () => {
  const broken = catalog
    .filter((entry) => entry.backbone)
    .flatMap((entry) => {
      try {
        backbone(entry)
        return []
      } catch (cause) {
        return [`${entry.id}: ${(cause as Error).message}`]
      }
    })
  assert.deepEqual(broken, [], "Give each action mark its own frame, in order.")
})

test("the library keeps its range of typefaces and grounds", () => {
  const share = (rows: string[][]) => {
    const count = new Map<string, number>()
    for (const row of rows) for (const key of new Set(row)) count.set(key, (count.get(key) ?? 0) + 1)
    return count
  }
  const type = share(
    catalog.map((entry) =>
      Array.from(
        readFileSync(new URL("../frames/" + entry.path, import.meta.url), "utf8").matchAll(/font: "(\w+)"/g),
        (match) => match[1]!,
      ),
    ),
  )
  const paper = share(catalog.map((entry) => [entry.defaults.paper.toLowerCase()]))
  const crowded = [...type, ...paper].filter(([, count]) => count > catalog.length / 5)
  assert.deepEqual(crowded, [], "One typeface or ground is taking over. Set the new pieces in something else.")
  assert.deepEqual(
    Object.keys(faces).filter((face) => !type.has(face)),
    [],
    "No piece uses these typefaces any more. Use them or drop their packages.",
  )
})

test("the published kit adds the same files as this checkout and survives a lost connection", async (t) => {
  const published = download()
  const requests: string[] = []
  const server = createServer((request, response) => {
    requests.push(request.url!)
    const bytes = published.get(request.url!)
    response.writeHead(bytes ? 200 : 404).end(bytes)
  }).listen(0, "127.0.0.1")
  await new Promise((done) => server.once("listening", done))
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  const folder = mkdtempSync(join(tmpdir(), "sodium-frames-test-"))
  const cache = process.env.XDG_CACHE_HOME
  process.env.XDG_CACHE_HOME = join(folder, "cache")
  t.after(() => {
    server.close()
    if (cache === undefined) delete process.env.XDG_CACHE_HOME
    else process.env.XDG_CACHE_HOME = cache
    rmSync(folder, { recursive: true, force: true })
  })
  const add = (kitFolder: string, to: string) =>
    promisify(execFile)(process.execPath, [
      join(kitFolder, "kit/scripts/frames.mjs"),
      "add",
      "photo-essay",
      "casa-tufo",
      "kiln-turn",
      "--to",
      join(folder, to),
    ])
  const tree = (to: string) =>
    new Map(
      readdirSync(join(folder, to), { recursive: true, withFileTypes: true })
        .filter((item) => item.isFile())
        .map((item) => {
          const path = join(item.parentPath, item.name)
          return [path.slice(join(folder, to).length), readFileSync(path).toString("base64")]
        }),
    )

  const installed = await installKit(base)
  assert.equal(requests.length, 2, "Only the index and the source come before a piece is chosen.")
  await Promise.all([add(installed, "published"), add(join(import.meta.dirname, "../frames"), "checkout")])
  assert.deepEqual(tree("published"), tree("checkout"))
  const images = requests.filter((url) => url.endsWith(".webp"))
  const all = [...published.keys()].filter((url) => url.endsWith(".webp"))
  assert.ok(images.length && images.length < all.length, "Fetch the artwork of the chosen pieces only.")

  server.close()
  server.closeAllConnections()
  assert.equal(await installKit(base), installed, "The saved kit must open offline.")
})

test("a damaged Frames download is refused", async (t) => {
  const published = download()
  const server = createServer((request, response) => {
    const bytes = published.get(request.url!)
    response.end(request.url!.endsWith("index.json") ? bytes : "<html>Sign in to this network</html>")
  }).listen(0, "127.0.0.1")
  await new Promise((done) => server.once("listening", done))
  const folder = mkdtempSync(join(tmpdir(), "sodium-frames-test-"))
  const cache = process.env.XDG_CACHE_HOME
  process.env.XDG_CACHE_HOME = folder
  t.after(() => {
    server.close()
    if (cache === undefined) delete process.env.XDG_CACHE_HOME
    else process.env.XDG_CACHE_HOME = cache
    rmSync(folder, { recursive: true, force: true })
  })
  await assert.rejects(installKit(`http://127.0.0.1:${(server.address() as AddressInfo).port}`), /damaged/)
})

test("piece addresses do not collide with Frames pages or files", () => {
  assert.deepEqual(
    ["guide", "films", "styles", "agents", "cli", "kit", "skills", "registry", "index"].filter((name) => ids.has(name)),
    [],
    "Rename the piece. The site already serves something at /frames/<name>.",
  )
})
