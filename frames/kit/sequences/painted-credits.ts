import { artwork } from "../shared/artwork.ts"
import { cover, mix, type Motion } from "../shared/frame.ts"
import { alpha, at, baked, clipped, disc, fitted, ground, hash, props, set, sheet, step, type Pen } from "../shared/studio.ts"

const art = artwork({
  incline: new URL("../assets/painted-credits/incline.webp", import.meta.url),
  glasshouse: new URL("../assets/painted-credits/glasshouse.webp", import.meta.url),
  ferry: new URL("../assets/painted-credits/ferry.webp", import.meta.url),
  crag: new URL("../assets/painted-credits/crag.webp", import.meta.url),
  fern: new URL("../assets/painted-credits/fern.webp", import.meta.url),
  post: new URL("../assets/painted-credits/post.webp", import.meta.url),
  deck: new URL("../assets/painted-credits/deck.webp", import.meta.url),
})
const marks = { glasshouse: 2.25, ferry: 4.5, sweep: 6.75, picture: 7, reveal: 7.5, open: 8, hold: 9 }
const slot = "Picture or clip"
const nearPost = baked(() => {
  const [image, pen] = sheet(640, 900)
  pen.filter = "blur(9px)"
  pen.drawImage(art.images.post, 28, -1900, 584, 3662)
  return image
})

function credit(c: Pen, text: string, ink: string, x: number, y: number, width: number, align: "left" | "right" = "left") {
  const type = { font: "serif", italic: true, weight: 500, align } as const,
    fit = (line: string) => fitted(c, line, 43, width, type)
  let size = fit(text)
  if (size < 34 && text.includes(" ")) {
    const middle = Math.floor(text.length / 2),
      before = text.lastIndexOf(" ", middle),
      after = text.indexOf(" ", middle),
      cut = after < 0 || (before >= 0 && middle - before < after - middle) ? before : after,
      top = text.slice(0, cut)
    text = text.slice(cut + 1)
    size = Math.min(fit(top), fit(text))
    set(c, top, x, y - size * 1.08, size, ink, type)
  }
  set(c, text, x, y, size, ink, type)
}

function snow(c: Pen, s: number) {
  for (let i = 0; i < 148; i++) {
    const depth = hash(i, 1),
      x = hash(i, 2) * 1840 - 40 - s * (22 + 45 * depth) + 13 * Math.sin(s * 2 + i),
      y = (hash(i, 3) * 780 + s * (45 + 83 * depth)) % 780 + 60
    alpha(c, 0.3 + depth * 0.6, () => disc(c, x, y, 0.7 + 2.4 * depth ** 3, "#fff7ef"))
  }
}

function butterfly(c: Pen, s: number, color: string) {
  const x = 636 - 268 * step(s, -0.4, 2.65),
    y = 548 - 137 * step(s, 0, 2) + 14 * Math.sin(6 * s)
  at(c, x, y, 1, -0.86 + Math.sin(6 * s) * 0.32, () => {
    c.scale(0.64 + 0.48 * Math.sin(s * 23), 1)
    c.fillStyle = color
    c.fill(new Path2D("M0 0Q-21 -24 -12 -2Q-13 10 0 2Q13 10 12 -2Q21 -24 0 0"))
  })
}

function reflections(c: Pen, s: number, left: number, color: string) {
  for (let i = 0; i < 36; i++) {
    const phase = s * 4 + i * 1.6,
      x = left + [119, 166, 173, 203][i % 4] + 4 * Math.cos(phase),
      y = 582 + hash(i, 7) * 78 + 2 * Math.sin(phase)
    alpha(c, 0.36 + Math.sin(phase) * 0.34, () => {
      c.fillStyle = color
      c.fillRect(x, y, 3 + hash(i, 8) * 11, 1 + hash(i, 9) * 2)
    })
  }
}

const motion: Motion = {
  id: "painted-credits",
  name: "Painted Credits",
  layer: "Sequences",
  description: "Credits slip behind a snowy crag, a fern and a ferry post. The post reveals a photograph of the same deck or your own footage, then the letterbox opens.",
  tags: ["photographs", "credits", "opening", "gouache", "parallax", "letterbox", "wipe", "cinema", "snow", "ferry", "illustration"],
  duration: 10,
  poster: 0.13,
  timing: { fps: 24, marks, windows: { [slot]: ["picture", "end"] } },
  sourceTime: (_, seconds) => Math.max(0, seconds - marks.picture),
  fields: ["title", "ink", "paper", "accent"],
  defaults: props("North Slope presents / The winter edition / Made by Still Works", "", "#000000", "#fff8e9", "#ffb33e"),
  media: [slot],
  prepare: art.prepare,
  samples: [
    [0.13, "Clear the crag"],
    [0.36, "Pass the fern"],
    [0.58, "Follow the painted rail"],
    [0.7125, "Wipe from paint to film"],
    [0.77, "See the same deck on film"],
    [0.94, "Open to the full deck"],
  ],
  cues: [
    { at: marks.glasshouse / 10, sound: "glass", pitch: -6, gain: 0.12 },
    { at: marks.ferry / 10, sound: "bell", pitch: -12, gain: 0.14 },
    { at: marks.sweep / 10, sound: "sweep", pitch: -9, length: 0.75, gain: 0.22, pan: 0.8, endPan: -0.8 },
  ],
  draw(c, t, p) {
    const s = Math.floor(t * 240 + 1e-6) / 24,
      a = art.images,
      deckLeft = -4 - 54 * step(s, marks.ferry - 0.55, marks.hold),
      wipe = step(s, marks.sweep, marks.reveal),
      bar = (450 - 800 / 2.39) * (1 - step(s, marks.open, marks.hold))
    if (!a.deck) return ground(c, p.paper)
    if (wipe < 1) {
      const scene = s < marks.glasshouse ? 0 : s < marks.ferry ? 1 : 2,
        local = s - [0, marks.glasshouse, marks.ferry][scene],
        pan = step(local, -0.55, scene === 2 ? 3.55 : 2.8),
        left = scene === 2 ? deckLeft : -4 - 54 * (scene === 1 ? 1 - pan : pan),
        text = p.title.split(" / ")[scene]?.trim() ?? ""
      c.drawImage([a.incline, a.glasshouse, a.ferry][scene], left, 103, 1664, 694)
      if (scene === 0) {
        credit(c, text, p.ink, 183 - 80 * pan, 631, 584)
        c.drawImage(a.crag, -27 - 223 * pan, 262, 500, 800)
        snow(c, local)
      } else if (scene === 1) {
        butterfly(c, local, p.accent)
        credit(c, text, p.ink, 1244 + 80 * pan, 581, 404, "right")
        at(c, 1480 + 242 * pan, 958, 1, 0.021 * Math.sin(3 * local), () => {
          c.drawImage(a.fern, -354, -401, 650, 1019)
        })
      } else {
        reflections(c, local, left, p.accent)
        credit(c, text, p.ink, 172 - 80 * pan, 270, 600)
        c.drawImage(a.post, 19 - 243 * pan, 54, 184, 1154)
      }
    }
    if (wipe > 0) {
      const x = mix(1856, -256, wipe)
      clipped(c, x, 0, 1600 - x, 900, 0, () => {
        if (p.images?.[0]) cover(c, p.images[0])
        else c.drawImage(a.deck, deckLeft, 0, 1664, 900)
      })
      if (wipe < 1) c.drawImage(nearPost(), x - 320, 0)
    }
    c.fillStyle = p.paper
    c.fillRect(0, 0, 1600, bar)
    c.fillRect(0, 900 - bar, 1600, bar)
  },
}
export default motion
