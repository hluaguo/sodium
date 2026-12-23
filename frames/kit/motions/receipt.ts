import { clamp, type Motion } from "../shared/frame.ts"
import { baked, ground, hash, pixels, props, set, shade, sheet } from "../shared/studio.ts"

const length = 8
const W = 372
const paper = baked(() => pixels(0.5, (x, y) => [252 - 7 * hash(x, y), 251 - 7 * hash(x, y), 247 - 8 * hash(x, y)]))
const items = [["1 sourdough, large", "5.40"], ["2 cardamom buns", "7.00"], ["1 filter coffee", "3.20"], ["1 oat milk", "0.00"], ["1 good morning", "0.00"]] as const
const print = baked((title: string, subtitle: string, ink: string) => {
  const [canvas, c] = sheet(W * 3, 720 * 3)
  c.scale(3, 3)
  const type = { font: "mono", weight: 500 } as const,
    [l, r, mid] = [26, W - 26, W / 2]
  set(c, title, mid, 62, 27, ink, { font: "mono", weight: 700, align: "center" })
  set(c, "14 Quay Street", mid, 88, 14.5, ink, { ...type, align: "center" })
  set(c, "Tue 22 Dec  07:41", mid, 108, 14.5, ink, { ...type, align: "center" })
  let y = 152
  const dash = () => {
    set(c, "-".repeat(36), mid, y, 14.6, ink, { ...type, align: "center" })
    y += 30
  }
  dash()
  for (const [name, price] of items) {
    set(c, name, l, y, 16, ink, type)
    set(c, price, r, y, 16, ink, { ...type, align: "right" })
    y += 29
  }
  dash()
  set(c, "TOTAL", l, y + 6, 27, ink, { ...type, weight: 700 })
  set(c, "15.60", r, y + 6, 27, ink, { ...type, weight: 700, align: "right" })
  y += 48
  dash()
  let x = l + 8
  for (let i = 0; x < r - 10; i++) {
    const w = 1.4 + Math.floor(hash(i, 5) * 3) * 1.5
    c.fillStyle = ink
    if (i % 2 === 0) c.fillRect(x, y - 6, w, 62)
    x += w
  }
  set(c, subtitle, mid, y + 84, 15, ink, { ...type, align: "center" })
  return canvas
})
const motion: Motion = {
  id: "receipt",
  name: "Receipt",
  layer: "Motions",
  description: "A till roll prints a breakfast in short jerks, then curls and tears off. The totals add up.",
  tags: ["receipt", "thermal printer", "shop", "price", "payment", "checkout", "mono", "paper", "small", "food", "list"],
  duration: length,
  poster: 0.86,
  timing: { fps: 60, marks: { print: 0.4, tear: 6.4 } },
  defaults: props("LOAF & SONS", "Thank you, come back warm", "#e7a48f", "#2a2624", "#2a2624"),
  samples: [
    [0.05, "Start the printer"],
    [0.22, "Print the shop"],
    [0.42, "List the breakfast"],
    [0.6, "Total it"],
    [0.86, "Tear it off"],
    [0.97, "Hold the receipt"],
  ],
  cues: [
    ...Array.from({ length: 22 }, (_, i) => ({ at: (0.4 + i * 0.27) / length, sound: "motor" as const, length: 0.16, gain: 0.12, pitch: 9 })),
    { at: 0.805, sound: "tear", gain: 0.5 },
  ],
  draw(c, t, p) {
    const s = t * length,
      raw = clamp((s - 0.4) / 5.7) * 22,
      out = ((Math.floor(raw) + clamp((raw % 1) * 2.2)) / 22) * 632,
      off = clamp((s - 6.4) / 0.5),
      x = 800 - W / 2,
      slot = 766,
      y = slot - out - 40 * off ** 0.5
    ground(c, p.paper)
    c.save()
    c.beginPath()
    c.rect(0, 0, 1600, slot)
    c.clip()
    c.translate(800, slot)
    c.rotate(-0.03 * off ** 0.6)
    c.translate(-800, -slot)
    const outline = new Path2D()
    for (let i = 0; i <= 62; i++) outline.lineTo(x + (i * W) / 62, y + (i % 2 ? 5 : 0))
    for (let i = 62; i >= 0; i--) outline.lineTo(x + (i * W) / 62, y + 632 + (i % 2 ? 5 : 0))
    outline.closePath()
    shade(c, "#7a35205c", 26, 12, () => {
      c.fillStyle = "#fbfaf6"
      c.fill(outline)
    })
    c.clip(outline)
    c.globalCompositeOperation = "multiply"
    c.drawImage(paper(), 0, 0, 1600, 900)
    c.drawImage(print(p.title, p.subtitle, p.ink), x, y + 6, W, 720)
    c.restore()
    c.fillStyle = "#33211c"
    c.fillRect(x - 26, slot, W + 52, 11)
  },
}
export default motion
