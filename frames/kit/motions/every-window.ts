import { artwork } from "../shared/artwork.ts"
import { clamp, cover, mix, type Motion } from "../shared/frame.ts"
import { alpha, at, clipped, disc, ground, measure, path, pill, props, rule, set, shade, soft, step, type Pen } from "../shared/studio.ts"

const length = 7
const photos = artwork({ alps: new URL("../assets/photos/alps.webp", import.meta.url) })
const left = 470,
  base = 462
const face = {
  chat: { font: "sans", weight: 430, track: -0.5 },
  code: { font: "mono", weight: 420, track: -1.6 },
  letter: { font: "typewriter", weight: 400, track: -1.4 },
  end: { font: "sans", weight: 560, track: -4.4 },
} as const
type Face = { font: "sans" | "mono" | "typewriter"; weight: number; track: number }
type Place = { until: number; box: [number, number, number, number]; radius: number; paper: string; ink: string; size: number; type: Face; draw(c: Pen): void }

const grow = 1.24
const small = (c: Pen, text: string, x: number, y: number, color: string, size = 19, weight = 430) =>
  set(c, text, x, y, size, color, { font: "sans", weight, track: -0.2 })
const bubble = (c: Pen, text: string, y: number) => {
  pill(c, 432, y - 35, measure(c, text, 23, face.chat) + 44, 54, 24, "#eeeeef")
  set(c, text, 454, y, 23, "#1c1c1f", face.chat)
}
const places: Place[] = [
  {
    until: 1.35, box: [400, 196, 800, 330], radius: 30, paper: "#ffffff", ink: "#1c1c1f", size: 30, type: face.chat,
    draw(c) {
      bubble(c, "Still on for Tuesday?", 266)
      bubble(c, "The printer just called", 332)
      c.strokeStyle = "#d9d9dc"
      c.lineWidth = 2
      c.beginPath()
      c.roundRect(432, 411, 736, 82, 41)
      c.stroke()
      disc(c, 1127, 452, 28, "#1c1c1f")
      c.lineCap = c.lineJoin = "round"
      path(c, [[1127, 463], [1127, 441]], "#fff", 3)
      path(c, [[1118, 450], [1127, 441], [1136, 450]], "#fff", 3)
    },
  },
  {
    until: 1.87, box: [340, 226, 920, 470], radius: 14, paper: "#fffdf8", ink: "#143d2b", size: 30, type: face.chat,
    draw(c) {
      for (const [i, day] of ["Thu 12", "Fri 13"].entries()) small(c, day, [454, 1032][i], 276, i ? "#8b8a83" : "#1c1c1f", 21, 560)
      rule(c, 340, 304, 1260, 304, "#e4e1d8")
      rule(c, 430, 304, 430, 696, "#e4e1d8")
      rule(c, 1012, 304, 1012, 696, "#e4e1d8")
      for (let i = 0; i < 4; i++) {
        const y = 330 + i * 98
        small(c, 9 + i + ":00", 362, y + 6, "#a19f96", 17)
        if (i) rule(c, 430, y - 12, 1260, y - 12, "#efece4")
      }
      pill(c, 440, 416, 562, 172, 8, "#cdeedb")
      c.fillStyle = "#1f9d61"
      c.fillRect(440, 416, 6, 172)
      small(c, "10:00 to 11:45", left, 502, "#2c6a4c", 20)
    },
  },
  {
    until: 2.39, box: [300, 254, 1000, 410], radius: 14, paper: "#16181d", ink: "#f4f1ea", size: 30, type: face.code,
    draw(c) {
      const line = (text: string, y: number, color: string) => set(c, text, 340, y, 24, color, { ...face.code, track: -0.8 })
      for (const i of [0, 1, 2]) disc(c, 334 + i * 25, 286, 7, "#3a3d45")
      line("2 files changed", 358, "#8a8f9b")
      line("launch.md   +1 -1", 398, "#8a8f9b")
      set(c, "note:", 340, base, 30, "#7fd6a4", face.code)
      line("branch  main", 540, "#5c616d")
    },
  },
  {
    until: 2.91, box: [310, 206, 980, 446], radius: 6, paper: "#ffffff", ink: "#17181b", size: 30, type: face.chat,
    draw(c) {
      c.fillStyle = "#f3f4f3"
      c.fillRect(310, 206, 980, 46)
      c.fillRect(310, 206, 58, 446)
      for (const [i, x] of [401, 748, 1170].entries()) small(c, "ABC"[i], x, 236, "#7b807d", 18, 520)
      for (let i = 0; i < 6; i++) {
        const y = 252 + i * 80
        rule(c, 310, y, 1290, y, "#dfe2e0")
        if (i < 5) small(c, String(i + 4), 333, y + 47, "#7b807d", 18, 520)
      }
      for (const x of [368, 450, 1062]) rule(c, x, 206, x, 652, "#dfe2e0")
      for (const [i, day] of ["Mon", "Tue", "Thu", "Fri"].entries()) small(c, day, 386, 300 + i * 80, "#7b807d", 21)
      small(c, "Late", 1086, 302, "#17181b", 25)
      small(c, "Ordered", 1086, 382, "#17181b", 25)
      small(c, "Proofs come back", left, 302, "#17181b", 25)
      small(c, "Paper is in the van", left, 382, "#17181b", 25)
      small(c, "Cake, eleven people", left, 542, "#17181b", 25)
      c.strokeStyle = "#167a4b"
      c.lineWidth = 4
      c.strokeRect(450, 412, 612, 80)
      c.fillStyle = "#167a4b"
      c.fillRect(1055, 485, 13, 13)
    },
  },
  {
    until: 3.43, box: [380, 130, 840, 900], radius: 2, paper: "#f7f0df", ink: "#2a2623", size: 32, type: face.letter,
    draw(c) {
      const line = (text: string, y: number) => set(c, text, left, y, 32, "#2a2623", face.letter)
      line("Dear Ines,", 334)
      line("Good news and bad.", 398)
    },
  },
  {
    until: 4.35, box: [420, 126, 760, 440], radius: 18, paper: "#101418", ink: "#ffffff", size: 30, type: { ...face.chat, weight: 520 },
    draw(c) {
      const image = photos.images.alps
      if (image) cover(c, image, 420, 126, 760, 440)
      const low = c.createLinearGradient(0, 330, 0, 566)
      low.addColorStop(0, "#0a121c00")
      low.addColorStop(1, "#0a121ccc")
      c.fillStyle = low
      c.fillRect(420, 330, 760, 246)
      small(c, "Add a place", left, 512, "#ffffffb0", 21)
    },
  },
]
const first = 0.55,
  last = 3.85

const motion: Motion = {
  id: "every-window",
  name: "Every Window",
  layer: "Motions",
  description: "One sentence keeps typing while the app around it changes from chat to calendar, terminal, sheet, letter and photo. The line never leaves its place.",
  tags: ["software", "typing", "apps", "integrations", "product demo", "launch", "cut", "chat", "calendar", "terminal", "spreadsheet", "keyboard", "works everywhere"],
  duration: length,
  poster: 0.4,
  timing: { fps: 60, marks: { type: first, calendar: 1.35, terminal: 1.87, sheet: 2.39, letter: 2.91, photo: 3.43, clear: 4.35 } },
  prepare: photos.prepare,
  defaults: props("We launch on Thursday now", "Tell everyone once", "#e8502f", "#fff6ec", "#3f86ff"),
  samples: [
    [0.13, "Start in the chat"],
    [0.23, "Cut to the calendar"],
    [0.31, "Keep typing in the terminal"],
    [0.4, "Carry on in the sheet"],
    [0.58, "Finish under a photo"],
    [0.85, "Leave the sentence"],
  ],
  cues: [
    { at: first / length, sound: "keys", gain: 0.24, length: last - first },
    ...places.slice(0, -1).map((place, i) => ({ at: place.until / length, sound: "tick" as const, gain: 0.3, pitch: i })),
    { at: 4.35 / length, sound: "sweep", gain: 0.2, length: 0.5 },
  ],
  draw(c, t, p) {
    const s = t * length,
      typed = p.title.slice(0, Math.floor(clamp((s - first) / (last - first)) * p.title.length + 0.001)),
      typing = s > first && s < last,
      blink = typing || (s * 1.6) % 1 < 0.58,
      clear = soft((s - 4.35) / 0.6)
    ground(c, p.paper)
    const index = Math.max(0, places.findIndex((place) => s < place.until || place === places.at(-1))),
      place = places[index],
      since = s - (index ? places[index - 1].until : -1),
      [x, y, w, h] = place.box
    c.save()
    c.translate(800, 450)
    c.scale(grow, grow)
    c.translate(-800, -450)
    if (clear < 1) {
      const settle = 1 + 0.018 * Math.exp(-since * 16)
      alpha(c, 1 - clear * 1.6, () => {
        c.translate(left, base)
        c.scale(settle, settle)
        c.translate(-left, -base + 60 * clear)
        shade(c, "#5a130047", 60, 26, () => pill(c, x, y, w, h, place.radius, place.paper))
        clipped(c, x, y, w, h, place.radius, () => place.draw(c))
      })
    }
    const room = (index === 3 ? 1040 : index === 0 ? 1070 : index === 1 ? 985 : 1150) - left,
      fit = Math.min(1, room / measure(c, p.title, place.size, place.type)),
      size = place.size * fit
    if (!clear) {
      const end = left + set(c, typed, left, base, size, place.ink, { ...place.type, track: place.type.track * fit })
      if (blink) pill(c, end + 3, base - size * 0.86, 3.5, size * 1.12, 1, p.accent)
      c.restore()
      return
    }
    c.restore()
    const big = Math.min(116, (1320 / measure(c, p.title, 116, face.end)) * 116),
      from = measure(c, p.title, big, { ...face.end, track: big * -0.038 }),
      k = mix((size * grow) / big, 1, clear)
    at(c, mix(800 + (left - 800) * grow, 800 - from / 2, clear), mix(450 + (base - 450) * grow, 474, clear), k, 0, () => {
      set(c, p.title, 0, 0, big, p.ink, { ...face.end, track: big * -0.038 })
    })
    alpha(c, step(s, 5.05, 5.5), () => set(c, p.subtitle, 800, 560 - 10 * step(s, 5.05, 5.5), 32, p.ink, { font: "sans", weight: 430, track: -0.4, align: "center" }))
  },
}
export default motion
