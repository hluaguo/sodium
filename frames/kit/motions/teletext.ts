import { type Motion } from "../shared/frame.ts"
import { fonts } from "../shared/fonts.ts"
import { baked, ground, props, sheet } from "../shared/studio.ts"

const length = 12
const K = 1600 / 42,
  R = 900 / 25.6
const palette = ["#000000", "#ff0000", "#00ff00", "#ffff00", "#0000ff", "#ff00ff", "#00ffff", "#ffffff"]
const [black, red, green, yellow, blue, , cyan, white] = [0, 1, 2, 3, 4, 5, 6, 7]
const scan = baked(() => {
  const [canvas, c] = sheet()
  c.fillStyle = "#0000003a"
  for (let y = 0; y < 900; y += 4) c.fillRect(0, y, 1600, 1.6)
  return canvas
})
const motion: Motion = {
  id: "teletext",
  name: "Teletext",
  layer: "Motions",
  description: "Page 448 builds a line at a time on forty columns and seven colours, with a sea made of character blocks.",
  tags: ["old screens", "1979", "ceefax", "television", "broadcast", "mosaic", "pixel", "table", "data", "news", "dense", "retro"],
  duration: length,
  poster: 0.5,
  timing: { fps: 30, marks: { page: 1.1, table: 1.5, warning: 3 } },
  fields: ["title", "subtitle"],
  defaults: props("HIGH TIDE", "EAST COAST", "#000000", "#ffff00", "#0000ff"),
  samples: [
    [0.03, "Search for the page"],
    [0.11, "Find the masthead"],
    [0.18, "Fill the table"],
    [0.3, "Flash the warning"],
    [0.5, "Roll the sea"],
    [0.95, "Hold the page"],
  ],
  cues: [
    { at: 0, sound: "static", length: 1, gain: 0.1 },
    { at: 0.092, sound: "arcade", note: 72, gain: 0.2 },
    ...Array.from({ length: 5 }, (_, i) => ({ at: 0.125 + i * 0.0234, sound: "tick" as const, gain: 0.26 })),
    { at: 0.25, sound: "arcade", note: 64, gain: 0.22 },
  ],
  draw(c, t, p) {
    const s = t * length,
      f = Math.floor(s * 4)
    ground(c, "#000")
    const put = (text: string, col: number, row: number, color: number, back = -1, tall = false) => {
      const x = K + col * K,
        y = 10 + row * R
      if (back >= 0) {
        c.fillStyle = palette[back]
        c.fillRect(x - 0.5, y - 0.5, text.length * K + 1, R * (tall ? 2 : 1) + 1)
      }
      c.fillStyle = palette[color]
      c.textAlign = "center"
      c.textBaseline = "alphabetic"
      c.font = "46px " + fonts.teletext
      for (const [i, letter] of [...text].entries()) {
        c.save()
        c.translate(x + (i + 0.5) * K, y + R * (tall ? 1.68 : 0.84))
        c.scale(1.72, tall ? 1.72 : 0.88)
        c.fillText(letter, 0, 0)
        c.restore()
      }
    }
    const page = s < 1.1 ? String(431 + Math.floor(s * 16)) : "448"
    put("P448", 0, 0, white)
    put("TIDEFAX " + page, 8, 0, white)
    put("Tue 22 Feb", 20, 0, yellow)
    put("19:06/" + String(Math.floor(41 + s) % 60).padStart(2, "0"), 31, 0, yellow)
    if (s < 1.1) return void c.drawImage(scan(), 0, 0)
    put(" ".repeat(40), 0, 1, white, blue, true)
    put(p.title.slice(0, 22), 2, 1, yellow, blue, true)
    put(p.subtitle.slice(0, 14), 38 - Math.min(14, p.subtitle.length), 1, cyan, blue, true)
    const level = (x: number) => 31 + 2.1 * Math.sin(x * 0.23 + f * 0.22) + 1.1 * Math.sin(x * 0.51 - f * 0.3)
    for (let j = 12; j < 42; j++)
      for (let i = 0; i < 80; i++) {
        const top = level(i),
          dx = (i - 61) * 0.93,
          dy = j - 22
        let color = black
        if (j >= top) color = j < top + 1.2 ? white : j < top + 4 && !(j > top + 2.6 && (i + j) % 2) ? cyan : blue
        else if (dx * dx + dy * dy < 74 && (dx + 4.2) ** 2 + (dy + 1.6) ** 2 >= 52) color = yellow
        else if ((i * 37 + j * 91) % 149 === 0 && j < 26) color = white
        if (!color) continue
        c.fillStyle = palette[color]
        c.fillRect(K + (i * K) / 2 - 0.4, 10 + (j * R) / 3 - 0.4, K / 2 + 0.8, R / 3 + 0.8)
      }
    put("PORT          A.M.        P.M.", 1, 14.6, green)
    const table = [["Saltby", "02 14", "5.1m", "14 38", "5.3m"], ["Morrow", "02 51", "4.6m", "15 12", "4.8m"], ["Ketch Haven", "03 20", "4.2m", "15 44", "4.4m"], ["Aldmouth", "04 05", "3.9m", "16 27", "4.0m"], ["Fen Staith", "04 33", "3.6m", "16 58", "3.8m"]]
    for (const [i, row] of table.entries()) {
      if (s < 1.5 + i * 0.28) break
      for (const [j, col] of [1, 15, 21, 27, 33].entries()) put(row[j], col, 16 + i * 1.15, j % 2 ? yellow : i % 2 ? cyan : white)
    }
    if (s < 3 || s % 1 < 0.62) put(" GALE WARNING  Force 8 later. See 401  ", 0, 22.2, white, red)
    for (const [text, col, color] of [["Weather", 1, red], ["Shipping", 11, green], ["Rail", 22, yellow], ["Index", 32, cyan]] as const) put(text, col, 23.6, color)
    c.drawImage(scan(), 0, 0)
  },
}
export default motion
