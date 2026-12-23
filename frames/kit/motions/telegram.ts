import { clamp, type Motion } from "../shared/frame.ts"
import { at, baked, fitted, ground, hash, multiply, pixels, press, props, rgb, rule, set, shade, sheet } from "../shared/studio.ts"

const length = 9
const form = baked((color: string) => {
  const base = rgb(color)
  return pixels(0.5, (x, y) => base.map((v) => v + 8 * (hash(x, y) - 0.5) + (hash(x >> 3, y >> 2) > 0.985 ? -16 : 0)))
})
const letters = baked((text: string, ink: string, size: number, seed: number) => {
  const [canvas, c] = sheet(900, 60)
  let x = 8
  for (const [i, letter] of [...text].entries()) {
    c.save()
    c.translate(x, 40 + (hash(i, seed) - 0.5) * 2.4)
    c.rotate((hash(i, seed + 3) - 0.5) * 0.03)
    c.globalAlpha = 0.72 + 0.28 * hash(i, seed + 7)
    set(c, letter, 0, 0, size, ink, { font: "typewriter" })
    c.restore()
    x += size * 0.6
  }
  return press(canvas, 0.3, seed)
})
const motion: Motion = {
  id: "telegram",
  name: "Telegram",
  layer: "Motions",
  description: "Gummed strips come off the printer and get pasted to a post office form. Six words each, because words cost money.",
  tags: ["old print", "1912", "telegram", "typewriter", "message", "post", "letter", "paper", "typing", "announcement", "history"],
  duration: length,
  poster: 0.8,
  timing: { fps: 60, marks: { first: 0.8, stamp: 6.9 } },
  defaults: props("ARRIVING FRIDAY STOP BRING UMBRELLA AND THE GOOD COAT STOP LAUNCH IS ON", "8 MAY 1912", "#ead9a9", "#24252b", "#46508c"),
  samples: [
    [0.04, "Take a blank form"],
    [0.18, "Type the first strip"],
    [0.36, "Paste the second"],
    [0.56, "Send the news"],
    [0.79, "Stamp the date"],
    [0.95, "Deliver it"],
  ],
  cues: [
    ...Array.from({ length: 44 }, (_, i) => ({ at: 0.09 + i * 0.0138, sound: "keys" as const, gain: 0.16, length: 0.05 })),
    { at: 0.767, sound: "press", pitch: -8, gain: 0.6 },
  ],
  draw(c, t, p) {
    const s = t * length,
      X = 486,
      Y = 284,
      w = 628,
      h = 332
    ground(c, "#7d8a7c")
    at(c, 800, 450, 1, -0.012, () => {
      c.translate(-800, -450)
      shade(c, "#1a221a66", 22, 10, () => {
        c.fillStyle = p.paper
        c.fillRect(X, Y, w, h)
      })
      c.save()
      c.beginPath()
      c.rect(X, Y, w, h)
      c.clip()
      c.drawImage(form(p.paper), 0, 0, 1600, 900)
      c.restore()
      const blue = p.accent,
        roman = { font: "times" } as const
      set(c, "POST OFFICE TELEGRAPHS", 800, Y + 44, 25, blue, { ...roman, align: "center", track: 3 })
      set(c, "If the Receiver of an Inland Telegram doubts its accuracy, he may have it repeated.", 800, Y + 64, 13, blue, { ...roman, align: "center" })
      rule(c, X + 26, Y + 78, X + w - 26, Y + 78, blue, 1.6)
      for (const [x, label] of [[X + 28, "Handed in at"], [X + 236, "Received at"]] as const) set(c, label, x, Y + 104, 15, blue, { ...roman, italic: true })
      rule(c, X + 26, Y + 116, X + w - 26, Y + 116, blue, 0.9)
      for (let i = 0; i < 4; i++) rule(c, X + 26, Y + 168 + i * 48, X + w - 26, Y + 168 + i * 48, blue + "66", 0.9)
      const words = p.title.split(" "),
        size = 24,
        strips = [""]
      for (const word of words) {
        if ((strips.at(-1)! + word).length * size * 0.6 > w - 96) strips.push("")
        strips[strips.length - 1] += (strips.at(-1) ? " " : "") + word
      }
      let from = 0.8
      const speed = Math.max(9, p.title.length / 5.3)
      for (const [i, text] of strips.slice(0, 4).entries()) {
        const shown = clamp(((s - from) * speed) / text.length)
        from += text.length / speed
        if (!shown) break
        const full = text.length * size * 0.6 + 18,
          y = Y + 134 + i * 48
        at(c, X + 36 + full / 2, y + 16, 1, (hash(i, 5) - 0.5) * 0.014, () => {
          shade(c, "#2a22104a", 4, 1.5, () => {
            c.fillStyle = "#f5eed8"
            c.fillRect(-full / 2, -17, 14 + (full - 14) * shown, 34)
          })
          const k = letters(text, p.ink, size, i + 2),
            cut = Math.max(1, 8 + Math.floor(shown * text.length) * size * 0.6)
          multiply(c, () => c.drawImage(k, 0, 0, cut, 60, -full / 2, -32, cut, 60))
        })
      }
      if (s > 6.9)
        at(c, X + w - 92, Y + h - 74, 1 + 0.25 * (1 - clamp((s - 6.9) / 0.09)), -0.16, () =>
          multiply(c, () => {
            c.globalAlpha = 0.82
            c.strokeStyle = p.ink
            c.lineWidth = 2.2
            for (const r of [52, 36]) {
              c.beginPath()
              c.arc(0, 0, r, 0, Math.PI * 2)
              c.stroke()
            }
            c.fillStyle = p.paper
            c.fillRect(-54, -12, 108, 24)
            c.strokeRect(-54, -12, 108, 24)
            set(c, p.subtitle, 0, 6, fitted(c, p.subtitle, 16, 96, roman), p.ink, { ...roman, align: "center" })
            c.globalAlpha = 1
          }),
        )
    })
  },
}
export default motion
