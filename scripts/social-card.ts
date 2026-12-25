import { existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { createCanvas, GlobalFonts, loadImage, Path2D, type SKRSContext2D } from "@napi-rs/canvas"
import { DOUBLET_LOWER_PATH, DOUBLET_UPPER_PATH } from "../site/lib/brand-mark.ts"
import { DOT } from "../site/lib/dock-glyphs.ts"
import { familyOf } from "../site/lib/discovery.ts"
import { frameKind, itemKind, socialTitle, type PageMeta } from "../site/lib/seo.ts"

const ink = { paper: "#FAF9F6", text: "#191816", muted: "#6C6962", signal: "#D98218" }
const night = { paper: "#141311", text: "#F4F2EC", muted: "#A6A298", signal: "#F0A030" }

const patterns = {
  ...DOT,
  chart: ["...#...", "...##..", "..###..", ".####..", ".#####.", "######.", "#######"],
  rows: ["#######", ".......", "#.#####", ".......", "#.#####", ".......", "#.#####"],
  clock: ["..###..", ".#...#.", "#..#..#", "#..#..#", "#...#.#", ".#...#.", "..###.."],
  date: [".#...#.", "#######", "#.....#", "#######", "#..#..#", "#....##", "#######"],
  sliders: [".##....", "#######", ".##....", ".......", "....##.", "#######", "....##."],
  cursor: ["#......", "##.....", "###....", "####...", "#####..", "#..#...", "....#.."],
  check: [".......", "......#", ".....##", "#...##.", "##.##..", ".###...", "..#...."],
  message: [".#####.", "#.....#", "#.....#", "#.....#", ".#####.", ".##....", ".#....."],
  command: [".#...#.", "#.#.#.#", ".#####.", "..#.#..", ".#####.", "#.#.#.#", ".#...#."],
  terminal: [".......", "#......", ".#.....", "..#....", ".#.....", "#..####", "......."],
  pulse: ["...#...", "...#...", ".#.#.#.", "#######", ".#.#.#.", "...#...", "...#..."],
  fields: [".......", "#######", "#.....#", "#.#...#", "#.....#", "#######", "......."],
  layers: [".######", ".#....#", "######.", "#...##.", "#...##.", "#...#..", "#####.."],
  letter: ["#######", "#..#..#", "...#...", "...#...", "...#...", "...#...", "..###.."],
  person: ["..###..", "..#.#..", "..###..", ".......", ".#####.", "#.....#", "#.....#"],
  lock: ["..###..", ".#...#.", ".#...#.", "#######", "###.###", "###.###", ".#####."],
  sparkle: ["...#...", "...#...", "..###..", "#######", "..###..", "...#...", "...#..."],
  play: [".#.....", ".###...", ".#####.", ".######", ".#####.", ".###...", ".#....."],
} as const

const families: Record<string, keyof typeof patterns> = {
  "Actions & confirmation": "cursor",
  "Form fields & editing": "fields",
  "Choices & ranges": "sliders",
  "Navigation & layout": "components",
  "Disclosure & overlays": "layers",
  "Feedback & progress": "pulse",
  "Data & display": "chart",
  "Agent interaction": "message",
  "Date & time": "date",
  "Charts & visualization": "chart",
  "Motion controls": "sliders",
  "Scheduling & travel": "date",
  "Files & feedback": "fields",
  "Media & design": "play",
  "Design tools": "sliders",
  "Data & reporting": "rows",
  Scheduling: "clock",
  "Agent workflows": "terminal",
  "Work & planning": "rows",
  "AI & developer tools": "terminal",
  "Data & operations": "chart",
  "Accounts & commerce": "person",
  "Sites & content": "templates",
  "Text & typography": "letter",
  "Fields & backgrounds": "sparkle",
  "Cards & image effects": "layers",
  "Scroll & interactive motion": "play",
  Portfolio: "person",
}

function glyph(meta: PageMeta) {
  if (!meta.item) {
    if (meta.kind === "brand" || meta.path === "/docs/theming") return patterns.sliders
    if (meta.kind === "fix") return patterns.cursor
    if (meta.kind === "frame" || meta.kind === "motion") return patterns.pulse
    if (meta.kind === "frames") return patterns.frames
    if (meta.kind === "library") return patterns.layers
    if (meta.kind === "recipes") return patterns.layers
    if (meta.kind === "playground") return meta.work ? patterns.letter : patterns.play
    if (meta.recipe) {
      if (meta.recipe.group === "Actions") return patterns.check
      if (meta.recipe.group === "Data")
        return meta.recipe.example.startsWith("line-chart") ? patterns.pulse : patterns.rows
      return meta.recipe.example.startsWith("calendar") ? patterns.date : patterns.fields
    }
    if (meta.path === "/docs/mcp") return patterns.terminal
    if (meta.path === "/docs/motion") return patterns.play
    if (meta.kind === "blocks" || meta.kind === "components" || meta.kind === "primitives" || meta.kind === "templates")
      return patterns[meta.kind]
    return patterns.docs
  }
  const item = meta.item
  if (/calendar|date-|agenda|schedule|planner/.test(item.name)) return patterns.date
  if (/time-|local-time/.test(item.name)) return patterns.clock
  if (/table|csv|column|audit-log/.test(item.name)) return patterns.rows
  if (/search/.test(item.name)) return patterns.search
  if (/command|shortcut/.test(item.name)) return patterns.command
  if (/password|api-keys|permission|sign-in/.test(item.name)) return patterns.lock
  if (/switch|slider/.test(item.name)) return patterns.sliders
  if (/confirm|approval|check/.test(item.name)) return patterns.check
  if (/voice|wave/.test(item.name)) return patterns.pulse
  return patterns[families[familyOf(item)] ?? "components"]
}

function dotField(ctx: SKRSContext2D, glyph: readonly string[], color: string) {
  ctx.fillStyle = color
  for (let y = -5; y <= 5; y++) {
    for (let x = -5; x <= 5; x++) {
      const active = glyph[y + 3]?.[x + 3] === "#"
      const proximity = Math.max(0, 1 - Math.hypot(x, y) / 6)
      if (!active && proximity === 0) continue
      ctx.globalAlpha = active ? 1 : 0.1 + 0.32 * proximity
      ctx.beginPath()
      ctx.arc(936 + x * 40, 316 + y * 40, active ? 16 : 1 + 3 * proximity, 0, 2 * Math.PI)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
}

function heading(ctx: SKRSContext2D, title: string) {
  const words = title.split(" ")
  for (let size = 88; size >= 48; size -= 4) {
    ctx.font = "600 " + size + 'px "Sodium Archivo"'
    ctx.letterSpacing = -size * 0.032 + "px"
    const width = (word: string) => ctx.measureText(word).width
    if (width(title) <= 628) return { size, lines: [title] }
    const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")])
    const best = splits.sort((a, b) => Math.max(...a.map(width)) - Math.max(...b.map(width)))[0]
    if (best && best.every((word) => width(word) <= 628)) return { size, lines: best }
  }
  throw new Error("Social card title is too long: " + title)
}

for (const [name, alias] of [
  ["archivo", "Sodium Archivo"],
  ["geist-mono", "Sodium Mono"],
]) {
  const path = import.meta.resolve(`@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`)
  if (!GlobalFonts.registerFromPath(fileURLToPath(path), alias)) throw new Error("Missing font: " + name)
}

const posters = new URL("../frames/kit/library/posters/", import.meta.url)

export async function socialCard(meta: PageMeta) {
  const canvas = createCanvas(1200, 630)
  const ctx = canvas.getContext("2d")
  const poster = meta.frame && fileURLToPath(new URL(meta.frame.id + ".webp", posters))
  if (poster && existsSync(poster)) {
    ctx.drawImage(await loadImage(poster), 0, -22.5, 1200, 675)
    return canvas.encode("jpeg", 82)
  }
  const palette = meta.item?.category === "Motion" || meta.path === "/docs/mcp" ? night : ink
  ctx.lang = "en"
  ctx.fillStyle = palette.paper
  ctx.fillRect(0, 0, 1200, 630)
  ctx.save()
  ctx.translate(68, 60)
  ctx.scale(2, 2)
  ctx.fillStyle = palette.text
  ctx.fill(new Path2D(DOUBLET_UPPER_PATH))
  ctx.fill(new Path2D(DOUBLET_LOWER_PATH))
  ctx.fillStyle = palette.signal
  ctx.beginPath()
  ctx.arc(25.6, 13.1, 1.9, 0, 2 * Math.PI)
  ctx.fill()
  ctx.restore()
  ctx.fillStyle = palette.text
  ctx.font = '600 44px "Sodium Archivo"'
  ctx.letterSpacing = "-1.4px"
  ctx.fillText("Sodium", 144, 108)
  if (meta.work && meta.work.slug !== "split-flap") {
    const cover = await loadImage(
      fileURLToPath(new URL(`../public/playground-assets/${meta.work.slug}.png`, import.meta.url)),
    )
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(728, 104, 416, 416, 32)
    ctx.clip()
    ctx.imageSmoothingEnabled = meta.work.slug !== "rain-window" && meta.work.slug !== "sunset-slider"
    ctx.drawImage(cover, 728, 104, 416, 416)
    ctx.restore()
  } else dotField(ctx, glyph(meta), palette.text)
  const title = heading(ctx, socialTitle(meta))
  const top = 340 - (title.size * title.lines.length) / 2
  for (const [i, line] of title.lines.entries()) ctx.fillText(line, 72, top + title.size * (i + 0.84))
  ctx.fillStyle = palette.muted
  ctx.font = '450 23px "Sodium Mono"'
  ctx.letterSpacing = "0px"
  const kind = meta.work
    ? "Playground"
    : meta.item
      ? itemKind(meta.item)
      : meta.frame
        ? frameKind(meta.frame)
        : (meta.guide?.group ?? "Library")
  ctx.fillText(kind.toUpperCase(), 76, top - 20)
  ctx.font = '400 24px "Sodium Mono"'
  ctx.letterSpacing = "-0.8px"
  ctx.fillText(
    meta.kind === "frames" || meta.kind === "frame" || meta.kind === "library"
      ? "UI  ·  Motion  ·  Source"
      : meta.kind === "playground"
        ? "Interactive demo  ·  Solid 2"
        : "React 19  ·  Solid 2  ·  MIT",
    76,
    556,
  )
  ctx.fillStyle = palette.text
  ctx.textAlign = "right"
  ctx.fillText("sodium-ui.dev", 1124, 556)
  return meta.frame ? canvas.encode("jpeg", 82) : canvas.encode("png")
}
