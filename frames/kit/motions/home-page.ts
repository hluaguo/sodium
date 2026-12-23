import { clamp, mix, type Motion } from "../shared/frame.ts"
import { baked, disc, ground, measure, pointer, props, random, set, sheet, soft, type Pen } from "../shared/studio.ts"

const length = 10
const stars = baked(() => {
  const [canvas, c] = sheet(180, 180),
    r = random(2)
  c.fillStyle = "#000033"
  c.fillRect(0, 0, 180, 180)
  for (let i = 0; i < 34; i++) {
    c.fillStyle = ["#fff", "#9cf", "#fc9", "#66c"][Math.floor(r() * 4)]
    const s = r() > 0.85 ? 4 : 2
    c.fillRect(Math.floor(r() * 90) * 2, Math.floor(r() * 90) * 2, s, s)
  }
  return canvas
})
const kite = baked(() => {
  const [canvas, c] = sheet(180, 132)
  for (let y = 0; y < 132; y++) {
    const v = y / 132
    c.fillStyle = `rgb(${mix(70, 190, v)} ${mix(130, 215, v)} ${mix(210, 240, v)})`
    c.fillRect(0, y, 180, 1)
  }
  c.fillStyle = "#5e8f3c"
  c.beginPath()
  c.moveTo(0, 116)
  c.quadraticCurveTo(80, 100, 180, 118)
  c.lineTo(180, 132)
  c.lineTo(0, 132)
  c.fill()
  for (const [points, color] of [[[[118, 14], [92, 40], [112, 46]], "#d8262c"], [[[118, 14], [112, 46], [142, 40]], "#f2c21a"], [[[92, 40], [112, 46], [98, 84]], "#2447b5"], [[[112, 46], [142, 40], [98, 84]], "#e8761c"]] as const) {
    c.fillStyle = color
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.fill()
  }
  c.strokeStyle = "#fff"
  c.beginPath()
  c.moveTo(98, 84)
  c.bezierCurveTo(70, 100, 110, 108, 60, 124)
  c.stroke()
  const image = c.getImageData(0, 0, 180, 132)
  for (let i = 0; i < image.data.length; i++) if (i % 4 < 3) image.data[i] = Math.round(image.data[i] / 51) * 51
  c.putImageData(image, 0, 0)
  return canvas
})
const bevel = (c: Pen, x: number, y: number, w: number, h: number, face: string, sunk = false) => {
  c.fillStyle = sunk ? "#666" : "#fff"
  c.fillRect(x, y, w, h)
  c.fillStyle = sunk ? "#fff" : "#666"
  c.fillRect(x + 3, y + 3, w - 3, h - 3)
  c.fillStyle = face
  c.fillRect(x + 3, y + 3, w - 6, h - 6)
}
const roman = { font: "times" } as const
const motion: Motion = {
  id: "home-page",
  name: "Home Page 1999",
  layer: "Motions",
  description: "A personal web page over a slow modem, with a starry tile, blue links, a hit counter and a picture that arrives in strips.",
  tags: ["old screens", "1999", "web 1.0", "internet", "retro", "browser", "links", "nostalgia", "html", "pixel", "personal site", "loading"],
  duration: length,
  poster: 0.85,
  timing: { fps: 60, marks: { load: 0.5, picture: 2.2, click: 8 } },
  defaults: props("Welcome to Kite World!!", "You are visitor number", "#ffff99", "#000000", "#0000ee"),
  samples: [
    [0.03, "Dial in"],
    [0.12, "Tile the stars"],
    [0.3, "Read the welcome"],
    [0.5, "Wait for the picture"],
    [0.85, "Count one more visitor"],
    [0.98, "Follow a link"],
  ],
  cues: [
    { at: 0.01, sound: "static", length: 1.4, gain: 0.12 },
    { at: 0.05, sound: "arcade", note: 74, gain: 0.12 },
    { at: 0.08, sound: "arcade", note: 69, gain: 0.12 },
    { at: 0.8, sound: "press", pitch: 6, gain: 0.4 },
  ],
  draw(c, t, p) {
    const s = t * length,
      f = Math.floor(s * 2)
    ground(c, s < 0.5 ? "#c0c0c0" : c.createPattern(stars(), "repeat")!)
    if (s < 0.9) return
    const L = 210,
      W = 1180
    bevel(c, L, 0, W, 900, p.paper)
    const line = (at: number, draw: () => void) => s > at && draw()
    line(0.9, () => {
      const size = Math.min(66, (66 * 1080) / measure(c, p.title, 66, { ...roman, weight: 700 }))
      set(c, p.title, 800, 92, size, "#cc0000", { ...roman, weight: 700, align: "center" })
    })
    line(1.1, () => {
      for (let i = 0; i < 108; i++) {
        c.fillStyle = "hsl(" + ((i * 360) / 108 + f * 24) + " 100% 45%)"
        c.fillRect(L + 50 + i * 10, 118, 10, 7)
      }
    })
    line(1.3, () => {
      c.save()
      c.beginPath()
      c.rect(L + 50, 138, W - 100, 44)
      c.clip()
      set(c, "*** The festival is on Sunday, bring string *** New photos from Whitstable *** Sign my guestbook ***", L + W - 60 - (s - 1.3) * 190, 171, 28, "#006600", { font: "mono", weight: 700 })
      c.restore()
    })
    line(1.6, () => {
      bevel(c, L + 50, 200, 280, 420, "#99ccff")
      set(c, "Menu", L + 190, 244, 32, p.ink, { ...roman, weight: 700, align: "center" })
      for (const [i, name] of ["How to build one", "My 14 kites", "Wind reports", "Photos", "Guestbook", "Links"].entries()) {
        const y = 296 + i * 50,
          hot = i === 3 && s > 8,
          color = hot ? "#ee0000" : i === 1 ? "#551a8b" : p.accent
        disc(c, L + 80, y - 8, 5, "#cc0000")
        const w = set(c, name, L + 100, y, 27, color, roman)
        c.fillRect(L + 100, y + 4, w, 2)
        if (i === 3 && f % 2) set(c, "NEW!", L + 112 + w, y - 4, 20, "#ee0000", { font: "mono", weight: 700 })
      }
    })
    line(2, () => {
      const lines = ["Hi! My name is Graham and I fly kites. This page", "is all about them. I have been building my own", "since 1987 and I am happy to answer questions."]
      for (const [i, text] of lines.entries()) set(c, text, L + 366, 238 + i * 35, 28, p.ink, roman)
    })
    line(2.2, () => {
      const image = kite(),
        rows = Math.floor(clamp((s - 2.2) / 4.6) * 22),
        [x, y, k] = [L + 370, 348, 2.5]
      bevel(c, x - 6, y - 6, 180 * k + 12, 132 * k * 0.82 + 12, "#cccccc", true)
      c.imageSmoothingEnabled = false
      if (rows) c.drawImage(image, 0, 0, 180, rows * 6, x, y, 180 * k, rows * 6 * k * 0.82)
      c.imageSmoothingEnabled = true
      set(c, "Red Devil, 1998.", x + 474, y + 40, 26, p.ink, { ...roman, weight: 700 })
      for (const [i, text] of ["Ripstop nylon,", "6 ft wingspan.", "Lost at sea.", "Then found."].entries()) set(c, text, x + 474, y + 78 + i * 34, 26, p.ink, roman)
    })
    line(3, () => {
      const n = "004" + String(212 + Math.floor(soft((s - 6.6) / 0.4) + 0.5))
      set(c, p.subtitle, 640, 712, 28, p.ink, { ...roman, align: "center" })
      for (const [i, digit] of [...n].entries()) {
        c.fillStyle = "#111"
        c.fillRect(800 + i * 34, 682, 32, 44)
        set(c, digit, 816 + i * 34, 718, 40, "#00ff44", { font: "teletext", align: "center" })
      }
    })
    line(3.4, () => {
      set(c, "Best viewed in 800 x 600. Last updated 14 March 1999.", 800, 794, 23, p.ink, { ...roman, italic: true, align: "center" })
      for (const [i, [text, face]] of [["MADE WITH NOTEPAD", "#003399"], ["KITE RING", "#990066"], ["FREE HTML", "#006633"]].entries() as ArrayIterator<[number, string[]]>) {
        bevel(c, 476 + i * 220, 820, 206, 46, face)
        set(c, text, 579 + i * 220, 850, 17, "#fff", { font: "pixel", align: "center" })
      }
    })
    const go = soft((s - 6.9) / 0.9)
    pointer(c, mix(1130, 368, go), mix(640, 440, go), s > 8 && s < 8.2 ? 1 : 0, 1.5)
  },
}
export default motion
