import { cover, mix, range, TAU, type FrameProps, type Motion } from "../shared/frame.ts"
import { alpha, at, baked, clipped, disc, fitted, ground, measure, props, random, set, shade, sheet, step, type Pen } from "../shared/studio.ts"

const length = 8
const type = { font: "display", weight: 600, track: -2.3 } as const
const lilac = "#c9b6e4", teal = "#0e5a5e"
const side = 500, third = side / 3

function sentence(c: Pen, s: number, p: FrameProps) {
  const tokens = p.title.match(/(?:\[[^\]]+\]|[^\s[])+/g) ?? []
  const colors = [lilac, teal, p.accent]
  const marked = tokens.flatMap((word, i) => word.includes("[") ? [i] : []).slice(0, 3)
  if (!marked.length) {
    const n = Math.min(3, tokens.length)
    for (let i = 0; i < n; i++) marked.push(Math.floor((i + 0.5) * tokens.length / n))
  }
  const words = tokens.map((token, i) => {
    const label = marked.indexOf(i), parts = token.split(/[\[\]]/)
    const [before, word, after] = parts.length === 3 && label >= 0 ? parts : ["", parts.join(""), ""]
    const tape = measure(c, word, 78, type) + (label < 0 ? 0 : 30)
    const offset = measure(c, before, 78, type)
    return { before, word, after, label, tape, offset, width: offset + tape + measure(c, after, 78, type) }
  })
  const widths = [0]
  for (const w of words) widths.push(widths.at(-1)! + w.width + 20)
  const total = widths.at(-1)!
  let split = words.length
  for (let i = 1; i < words.length; i++)
    if (Math.abs(widths[i] * 2 - total) < Math.abs(widths[split] * 2 - total)) split = i
  const k = Math.min(1, 1170 / Math.max(widths[split], total - widths[split]))
  const slide = step(s, 2.15, 2.5), join = step(s, 2.45, 2.7)
  const h = 90 * mix(k, 1, join)
  let count = 0
  for (const [i, w] of words.entries()) {
    const line = i < split ? 0 : 1, start = line ? widths[split] : 0
    const x = 800 + k * (widths[i] - start - ((line ? total - start : widths[split]) - 20) / 2)
    const y = 450 + (words.length > 1 ? line * 2 - 1 : 0) * 53 * k
    const beat = Math.min(2, count) * 0.3, show = step(s, beat, beat + 0.25)
    const label = w.label, tape = step(s, beat + 0.1, beat + 0.35)
    if (label >= 0) {
      count++
      const target = 550 + label * third + (label - 1) * 18 * (1 - join)
      const left = mix(x + k * w.offset, target, slide)
      const width = mix(k * w.tape, third, slide)
      c.fillStyle = colors[label]
      c.fillRect(left, mix(y, 450, join) - h / 2, width * tape + (label < 2 ? join : 0), h)
    }
    const leave = (label < 0 ? range(s, 1.85, 2.05) : range(s, 1.92, 2.12)) ** 2
    if (!show || leave === 1) continue
    at(c, x, y, k, 0, () => {
      const dx = w.offset + (label < 0 ? 0 : 15), baseline = 26 + 89 * (1 - show - leave)
      clipped(c, -3, -45, w.width + 8, 90, 0, () => {
        if (w.before) set(c, w.before, 0, baseline, 78, p.ink, type)
        if (w.after) set(c, w.after, w.offset + w.tape - 8 - 15 * (1 - tape), baseline, 78, p.ink, type)
        set(c, w.word, dx, baseline, 78, p.ink, type)
        if (label === 1) clipped(c, w.offset, -45, w.tape * tape, 90, 0, () => set(c, w.word, dx, baseline, 78, "#f6f4ed", type))
      })
    })
  }
  for (let i = count; i < 3; i++) {
    c.fillStyle = colors[i]
    c.fillRect(550 + i * third, 450 - h / 2, (third + (i < 2 ? 1 : 0)) * join, h)
  }
}

function print(c: Pen, variant: number, accent: string, s: number) {
  const colors = [[teal, lilac, accent], [lilac, accent, teal], [accent, teal, lilac]][variant]
  c.fillStyle = colors[0]
  c.fillRect(-250, -250, side, side)
  if (s <= 3.3) {
    c.fillStyle = colors[1]
    c.fillRect(-250, -250, third, side)
    c.fillStyle = colors[2]
    c.fillRect(third / 2, -250, third, side)
    return
  }
  for (let i = 0; i < 6; i++) {
    const t = i - 2.5, u = variant ? 1 : step(s, 3.3 + i * 0.02, 4.2 + i * 0.02)
    const [x, y, angle, w, h, shift] = variant === 0
      ? [t * 85, Math.cos(i * 1.2) * 90, 14, 43, 153, 53]
      : variant === 1 ? [0, t * 76, 90, 38, 118 + Math.sin(i * Math.PI / 5) * 75, t * 34]
      : [t * 76, 0, 0, 38, 48 + i * 26, -36]
    for (const sign of [-1, 1]) {
      const start = third * sign + t * third / 6 - sign * third / 12
      at(c, mix(start, x, u), y * u, 1, u * angle * TAU / 360, () => {
        c.translate(0, sign * shift * u)
        c.scale(sign * mix(third / 6 + 1, w, u), mix(250, h, u))
        c.fillStyle = colors[sign < 0 ? 1 : 2]
        c.beginPath()
        c.moveTo(0, -1)
        c.lineTo(1 - u, -1)
        c.bezierCurveTo(1 - 0.44772 * u, -1, 1, -1 + 0.44772 * u, 1, -1 + u)
        c.lineTo(1, 1 - u)
        c.bezierCurveTo(1, 1 - 0.44772 * u, 1 - 0.44772 * u, 1, 1 - u, 1)
        c.lineTo(0, 1)
        c.fill()
      })
    }
  }
}

const card = baked(() => {
  const [canvas, c] = sheet(900, 900), grain = c.createImageData(900, 900), rand = random(241)
  for (let i = 0; i < grain.data.length; i += 4) {
    const v = rand() - 0.5
    grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = v > 0 ? 255 : 0
    grain.data[i + 3] = Math.abs(v) * 31
  }
  c.putImageData(grain, 0, 0)
  const fold = c.createLinearGradient(0, 0, 17, 0)
  for (const [stop, color] of ["#2417108c", "#fff4df57", "#fff4df18", "#23161336", "#24171000"].entries()) fold.addColorStop(stop / 4, color)
  c.fillStyle = fold
  c.fillRect(0, 0, 17, 900)
  c.fillStyle = "#fdf3d990"
  for (let i = 0; i < 380; i++) c.fillRect(rand() ** 3 * 7, rand() * 900, rand() * 2, rand() * 6)
  return canvas
})

const vinyl = baked(() => {
  const [canvas, c] = sheet(1000, 1000), rand = random(42)
  c.translate(500, 500)
  disc(c, 0, 0, 497, "#101013")
  for (let r = 194; r < 480; r += 4 + 2 * rand()) {
    if ([249, 319, 410, 480].some(edge => Math.abs(edge - r) < 4)) continue
    c.lineWidth = 1.5 + rand() * 1.6
    c.strokeStyle = "rgb(98 99 105 / " + (0.09 + rand() * 0.24) + ")"
    c.beginPath()
    c.arc(0, 0, r, 0, TAU)
    c.stroke()
  }
  for (const r of [168, 172, 185, 487, 492]) {
    c.lineWidth = 1.5
    c.strokeStyle = "#666770"
    c.beginPath()
    c.arc(0, 0, r, 0, TAU)
    c.stroke()
  }
  const [out, pen] = sheet(560, 560)
  shade(pen, "#10162444", 19, 11, () => disc(pen, 280, 280, 238, "#111"))
  pen.imageSmoothingQuality = "high"
  pen.drawImage(canvas, 40, 40, 480, 480)
  return out
})

const highlight = baked(() => {
  const [canvas, c] = sheet(480, 480)
  c.translate(240, 240)
  const shine = c.createConicGradient(-0.62, 0, 0)
  for (const offset of [0, 0.5])
    for (const [i, v] of [0, 0.02, 0.07, 0.34, 0.16, 0.03, 0, 0, 0.14, 0, 0].entries())
      shine.addColorStop(offset + i * 0.05, "rgb(231 237 250 / " + v + ")")
  disc(c, 0, 0, 235, shine)
  return canvas
})

const shadow = baked(() => {
  const [canvas, c] = sheet(640, 640)
  c.translate(320, 320)
  c.fillStyle = "#50483e"
  shade(c, "#12192344", 31, 18, () => c.fillRect(-249, -249, 498, 498))
  shade(c, "#12192370", 6, 4, () => c.fillRect(-250, -250, 500, 503))
  return canvas
})

const sleeves = baked((accent: string) => [0, 1, 2].map(i => {
  const [canvas, c] = sheet(640, 640)
  c.drawImage(shadow(), 0, 0)
  c.translate(320, 320)
  clipped(c, -250, -250, side, side, 0, () => {
    print(c, i, accent, 4.3)
    c.drawImage(card(), -250, -250, side, side)
  })
  return canvas
}))

function record(c: Pen, s: number, p: FrameProps) {
  const t = s - 4.8, spin = TAU / 1.8 * (t - 0.21 * (1 - Math.exp(-t / 0.21)))
  at(c, 280 * step(s, 4.8, 5.8), 0, 1, 0, () => {
    c.drawImage(vinyl(), -280, -280)
    at(c, 0, 0, 1, 0.17 * Math.sin(spin), () => c.drawImage(highlight(), -240, -240))
    at(c, 0, 0, 1, spin, () => {
      disc(c, 0, 0, 81, p.accent)
      c.fillStyle = lilac
      c.beginPath()
      c.arc(0, 0, 81, 0, Math.PI)
      c.fill()
      disc(c, 0, 0, 6, "#101113")
      disc(c, 0, 0, 4, p.paper)
    })
    for (const y of [-0.65, 0.65]) {
      c.beginPath()
      c.arc(0, y, 53, 0, TAU)
      c.strokeStyle = y < 0 ? "#0002" : "#fff3"
      c.lineWidth = 1.4
      c.stroke()
    }
  })
}

const motion: Motion = {
  id: "label-to-sleeve",
  name: "Label to Sleeve",
  layer: "Motions",
  description: "Three highlighted words slide together and unfold into a record sleeve. A record spins out as two more covers slide into place.",
  tags: ["old print", "record", "vinyl", "jazz", "sleeve", "album", "type", "labels", "paper", "geometric", "music"],
  duration: length,
  poster: 0.93,
  media: ["First cover"],
  defaults: props("We [kept] the [take] with the [cough].", "The Cough Sessions", "#e4e6e8", "#17181a", "#e8452c"),
  timing: {
    fps: 60,
    marks: {
      first: 0.1, second: 0.4, third: 0.7, leave: 1.85, join: 2.7, unfold: 2.85,
      bend: 3.3, cover: 4.3, tip: 4.55, spin: 4.8, spread: 5.7, series: 6.9,
    },
  },
  samples: [
    [0.16, "Read the labels"],
    [0.345, "Join the strips"],
    [0.486, "Bend the stripes"],
    [0.56, "Print the sleeve"],
    [0.71, "Spin the record"],
    [0.93, "Show the series"],
  ],
  cues: [
    ...[0.35, 0.65, 0.95].map((s, i) => ({ at: s / length, sound: "brush" as const, gain: 0.13, pitch: i * 2, length: 0.1 })),
    { at: 2.7 / length, sound: "latch", gain: 0.16 },
    { at: 2.85 / length, sound: "fold", gain: 0.16, length: 0.45 },
    { at: 4.8 / length, sound: "paper", gain: 0.2, length: 0.65 },
    { at: 6.9 / length, sound: "bass", gain: 0.18, note: 41, length: 0.6 },
  ],
  draw(c, t, p) {
    const s = t * length
    ground(c, p.paper)
    if (s < 2.7) return sentence(c, s, p)
    const grow = step(s, 2.85, 3.46), tip = step(s, 4.55, 5.32), pull = step(s, 4.8, 5.8)
    const spread = step(s, 5.7, 6.9), size = 1 - 0.07 * tip - 0.28 * spread
    const x = 800 - 130 * pull + 401 * spread, y = 450 - 29 * spread
    const h = mix(90, side, grow)
    for (let i = 2; i >= 0; i--) {
      const move = i === 1 ? step(s, 5.88, 6.9) : spread
      if (i && !move) continue
      const angle = -0.046 * tip + [0.012, 0.066, 0.026][i] * move
      at(c, x - i * 362 * move, y, size, angle, () => {
        c.transform(1, 0, 0.026 * tip, 1 - 0.054 * tip, 0, 0)
        if (i === 0 && pull) record(c, s, p)
        const image = i ? undefined : p.images?.[0]
        const depth = i ? step(move, 0, 0.15) : tip
        if (depth === 1 && !image) {
          c.drawImage(sleeves(p.accent)[i], -320, -320)
          return
        }
        alpha(c, depth, () => c.drawImage(shadow(), -320, -320))
        clipped(c, -250, -h / 2, side, h, 0, () => {
          print(c, i, p.accent, s)
          if (image) clipped(c, -250, -250, side * step(s, 4.3, 4.8), side, 0, () => cover(c, image, -250, -250, side, side))
          alpha(c, grow, () => c.drawImage(card(), -250, -250, side, side))
        })
      })
    }
    const title = step(s, 6.45, 6.9), style = { ...type, track: -0.5, align: "center" } as const
    alpha(c, title, () => set(c, p.subtitle, 800, 681 - 14 * title, fitted(c, p.subtitle, 27, 900, style), p.ink, style))
  },
}
export default motion
