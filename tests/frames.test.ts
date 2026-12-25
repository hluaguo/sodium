import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { test } from "node:test"
import { collections } from "../frames/kit/collections.ts"
import { featured, registry } from "../frames/kit/registry.ts"
import { backbone } from "../frames/kit/shared/backbone.ts"
import { direct, sources } from "../frames/kit/shared/direct.ts"
import { film, scene, shot } from "../frames/kit/shared/film.ts"
import { kinds, launchFilms, scoreMark } from "../frames/kit/scripts/scores.ts"
import scoreMarks from "../frames/kit/library/scores/marks.json" with { type: "json" }
import { faces } from "../frames/kit/shared/fonts.ts"
import { folders } from "../frames/kit/shared/layers.ts"
import { pieceFilm } from "../frames/kit/shared/recipes.ts"
import { loadFilm } from "../frames/kit/scripts/direct.mjs"
import { films, pageFor, readProps } from "../frames/kit/scripts/portable.mjs"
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
const campaigns = await films()

test("collections, featured pieces and films only name pieces in the kit", () => {
  const named = [
    ...featured.map((id) => ["registry.ts featured", id]),
    ...collections.flatMap((item) => [
      ...item.pieces.map((id) => [item.id + " pieces", id]),
      ...item.directions.map((direction) => [item.id + " / " + direction.style, direction.piece]),
    ]),
    ...catalog.flatMap((entry) => (entry.destination ? [[entry.id + " destination", entry.destination.id]] : [])),
    ...campaigns.flatMap(({ source, plan }) => sources(plan).map((id) => [source, id])),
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
    ["guide", "make", "films", "styles", "agents", "cli", "kit", "skills", "registry", "index"].filter((name) =>
      ids.has(name),
    ),
    [],
    "Rename the piece. The site already serves something at /frames/<name>.",
  )
})

test("the JSON of every film tells the same story as its code", () => {
  for (const { id, plan } of campaigns) {
    const code = catalog.filter((entry) => sources(plan).includes(entry.id))
    const copy = direct(JSON.parse(JSON.stringify(plan)), code)
    const original = direct(plan, code)
    assert.deepEqual(copy.marks, original.marks, id)
    for (let at = 0; at < copy.duration; at += 0.25) assert.deepEqual(copy.trace(at), original.trace(at), id)
  }
})

test("every visual piece fits in a film with its own words", () => {
  for (const entry of catalog.filter((item) => !item.music)) {
    const single = film(pieceFilm(entry))
    assert.ok(Math.abs(single.duration - entry.duration) < 1e-9, entry.id)
  }
})

test("shots follow each other and names share one clock", () => {
  const draw = () => {}
  const clip = film({
    name: "Order",
    marks: { hit: "two+12f" },
    shots: {
      one: scene(draw, { length: 2 }),
      two: scene(draw, {
        length: "4b",
        camera: [
          { at: 1, zoom: 1 },
          { at: "hit", zoom: 2 },
        ],
      }),
      three: scene(draw, { length: 1 }),
    },
  })
  assert.deepEqual(clip.marks, { one: 0, two: 2, three: 4, hit: 2.4 })
  assert.equal(clip.duration, 5)
  assert.deepEqual(
    clip.plan.shots[1]!.camera?.map(({ at }) => clip.time(at as "hit")),
    [3, 2.4],
  )
})

test("a scene knows the width in view", () => {
  const seen: number[] = []
  const clip = film({ name: "Wide", shots: { a: scene((_c, _t, { span }) => void seen.push(span), { length: 1 }) } })
  const canvas = new Proxy({} as CanvasRenderingContext2D, {
    get: (_, key) => (key === "canvas" ? { width: 1600, height: 900 } : () => {}),
  })
  clip.draw(canvas, 0.5, { ...clip.defaults })
  clip.draw(canvas, 0.5, { ...clip.defaults, span: 506.25 })
  assert.deepEqual(seen, [1600, 506.25])
})

test("a film explains a wrong name", () => {
  const draw = () => {}
  const words = catalog.find((entry) => entry.id === "one-word")!
  const wrong = (options: object) => () => film({ name: "Wrong", shots: { a: shot(words, options) } })
  assert.throws(wrong({ titel: "x" }), /has no “titel”. It takes title/)
  assert.throws(wrong({ media: { Photo: "x.png" } }), /no media called “Photo”/)
  assert.throws(wrong({ media: {}, pins: { "Say the first": "dorp" } }), /Unknown time “dorp”/)
  assert.throws(
    () => film({ name: "Wrong", shots: { a: shot("@House", { length: 1 }) } } as never),
    /not in the film’s media/,
  )
  assert.throws(() => film({ name: "Wrong", shots: { a: scene(draw, {} as never) } }), /Give “a” a length/)
})

test("a film outside the kit loads its own files", async (t) => {
  const folder = mkdtempSync(join(tmpdir(), "sodium-frames-test-"))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  const kitPath = JSON.stringify(relative(folder, fileURLToPath(new URL("index.ts", kit))))
  const write = (picture: string) =>
    writeFileSync(
      join(folder, picture + ".ts"),
      `import { film, scene } from ${kitPath}
import data from "./data.json" with { type: "json" }
import "./setup.ts"
import { grow } from "./grow.ts"
export default film({
  name: "Mine",
  shots: { bars: scene((c, t, { media }) => { c.fillRect(0, 0, grow(t) * data.width, 90); if (media.photo) c.drawImage(media.photo, 0, 0) }, { length: 2, media: { photo: "${picture}.png" } }) },
})`,
    )
  writeFileSync(join(folder, "data.json"), '{ "width": 400 }')
  writeFileSync(join(folder, "grow.ts"), "export const grow = (t: number): number => t / 2\n")
  writeFileSync(join(folder, "setup.ts"), "export const ready: string = 'setup ran'\n")
  writeFileSync(join(folder, "photo.png"), readFileSync(new URL("../public/og.png", import.meta.url)))
  write("photo")
  write("gone")
  const mine = await loadFilm(join(folder, "photo.ts"))
  const page = pageFor(mine.entry, readProps(mine.film, {}), mine.bundle())
  assert.match(page, /data:image\/png;base64/)
  assert.ok(mine.bundle().has("film/setup.ts"), "An import without names must travel with the film.")
  assert.ok(!page.includes(folder), "The page must not carry local paths.")
  const gone = await loadFilm(join(folder, "gone.ts"))
  assert.throws(() => readProps(gone.film, {}), /No file at .*gone\.png for “gone”/)
})

test("TypeScript finds wrong names in a film and accepts every film in the docs", async (t) => {
  const folder = mkdtempSync(join(tmpdir(), "sodium-frames-test-"))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  const at = (path: string) => JSON.stringify(relative(folder, fileURLToPath(new URL(path, kit))))
  const lines = [
    "prop: shot(words, { titel: 'Plan' })",
    "media: shot(page, { media: { Screenshot: 'page.png' } })",
    "moment: shot(page, { from: 'Pause to reed' })",
    "mark: shot(page, { pins: { 'Pause to read': 'dorp' } })",
    "unit: shot(page, { camera: [{ at: '2sec', zoom: 1 }] })",
    "input: shot('@Hose', { length: 2 })",
    "good: shot(page, { title: 'x', media: { 'Full-page screenshot': '@House' }, pins: { 'Pause to read': 'drop+2f' } })",
  ]
  writeFileSync(
    join(folder, "film.ts"),
    `import { film, shot } from ${at("index.ts")}
import words from ${at("motions/one-word.ts")}
import page from ${at("motions/browser-scroll.ts")}
export default film({ name: "Typos", marks: { drop: 2 }, media: { House: "house.jpg" }, shots: {
${lines.join(",\n")}
}, sounds: [
{ at: "dorp", sound: "bell" }] })`,
  )
  const docs = ["README.md", "kit/README.md", "skills/sodium-frames/SKILL.md"].flatMap((path) =>
    Array.from(
      readFileSync(new URL("../" + path, kit), "utf8").matchAll(/```ts\n([\s\S]*?)```/g),
      (match) => match[1]!,
    ),
  )
  const examples = docs.filter((code) => code.includes("export default film("))
  assert.ok(examples.length >= 5)
  for (const [i, code] of examples.entries())
    writeFileSync(
      join(folder, `example-${i}.ts`),
      code.replace(/"\.\/kit\/([^"]+)"/g, (_, path: string) => at(path)),
    )
  writeFileSync(
    join(folder, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        module: "ESNext",
        moduleResolution: "Bundler",
        target: "ES2022",
        lib: ["ES2022", "DOM", "DOM.Iterable"],
        types: [],
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        allowImportingTsExtensions: true,
      },
      include: ["*.ts"],
    }),
  )
  const tsc = fileURLToPath(new URL("../node_modules/typescript/bin/tsc", import.meta.url))
  const { stdout } = await promisify(execFile)(process.execPath, [tsc, "-p", folder, "--pretty", "false"]).catch(
    (cause: { stdout: string }) => cause,
  )
  assert.doesNotMatch(stdout, /example-/, stdout)
  const found = Array.from(stdout.matchAll(/film\.ts\((\d+),/g), (match) => Number(match[1]))
  assert.deepEqual(found, [5, 6, 7, 8, 9, 10, 13], stdout)
})

test("the folder commands take a picture and keep their own scripts working", async (t) => {
  const folder = mkdtempSync(join(tmpdir(), "sodium-frames-test-"))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  const picture = fileURLToPath(new URL("../public/og.png", import.meta.url))
  const run = (cwd: string, script: string, ...args: string[]) =>
    promisify(execFile)(process.execPath, [join(script, "kit/scripts/frames.mjs"), ...args], { cwd })
  const checkout = fileURLToPath(new URL("..", kit))
  const target = ["--viewport", "1200x630", "--target", "100,100,400,200"]
  await Promise.all([
    run(folder, checkout, "focus", "detail-lift", "--screen", picture, ...target, "--to", "focus"),
    run(folder, checkout, "init", "browser-scroll", "--media", `Full-page screenshot=${picture}`, "--to", "piece"),
    run(folder, checkout, "init", "release-day", "--title", "Version 5", "--to", "film"),
  ])
  await Promise.all(
    [
      ["focus", "film.json"],
      ["piece", "film.ts"],
      ["film", "film.ts"],
    ].map(([name, file]) => run(join(folder, name!), join(folder, name!), "render", file!, "again.html")),
  )
  await run(folder, checkout, "init", join(folder, "piece/film.ts"), "--to", "copy")
  assert.ok(readFileSync(join(folder, "copy/media/01.png")).equals(readFileSync(picture)))
})

test("launch films keep one score for every name, line and shape", async () => {
  const inputs = [
    { name: "Oto", line: "", ratio: "16:9" },
    { name: "Extraordinary Toolkit Pro", line: "Plan the week, share the work and see what is left", ratio: "9:16" },
    { name: "拾光笔记", line: "把每一天的灵感，安静地收进口袋", ratio: "1:1" },
    { name: "A/B | [Test] $title", line: "$subtitle / 50% | off", ratio: "9:16" },
  ] as const
  const phone = { width: 1179, height: 2556 }
  const screens = { words: [[]], pictures: [kinds.pictures, [phone], [phone, ...kinds.pictures]] }
  for (const [kind, sets] of Object.entries(screens))
    for (const set of sets)
      for (const input of inputs)
        for (const film of await launchFilms({ ...input, screens: set })) {
          const id = `${film.id}-${kind}`
          assert.equal(
            scoreMark(film),
            (scoreMarks as Record<string, number>)[id],
            `${id} has different sound for "${input.name}". Keep sounds independent of the copy, then run pnpm --dir frames scores.`,
          )
        }
})
