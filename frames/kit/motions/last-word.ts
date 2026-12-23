import { artwork } from "../shared/artwork.ts"
import { cover, type Motion } from "../shared/frame.ts"
import { alpha, fitted, ground, measure, props, set, step } from "../shared/studio.ts"

const duration = 9
const photos = artwork({
  rooms: new URL("../assets/last-word/tiny.webp", import.meta.url),
  pool: new URL("../assets/last-word/tidal.webp", import.meta.url),
  breakfast: new URL("../assets/last-word/upstairs.webp", import.meta.url),
})
const marks = {
  firstPause: 0.45, rooms: 1.3, dimRooms: 2.4,
  second: 2.8, secondPause: 3.15, pool: 3.7, ladder: 4.55, dimPool: 4.8,
  third: 5.2, thirdPause: 5.45, breakfast: 5.75, dimBreakfast: 7.05, close: 7.5,
}
const shots = [
  { photo: "rooms", phrase: marks.firstPause, cut: marks.rooms, fade: marks.dimRooms },
  { photo: "pool", phrase: marks.secondPause, cut: marks.pool, fade: marks.dimPool },
  { photo: "breakfast", phrase: marks.thirdPause, cut: marks.breakfast, fade: marks.dimBreakfast },
]
const type = { font: "times" } as const
const rail = "M979 655V694C968 695 962 698 962 702C962 715 1025 716 1025 703C1025 699 1019 696 1008 694V655Z"
const baseline = 838

const motion: Motion = {
  id: "last-word",
  name: "Last Word",
  layer: "Motions",
  description: "A hotel review starts on black. Each photograph supplies the last word a little sooner, with “tidal” tucked behind the pool ladder.",
  tags: ["photographs", "subtitles", "serif", "cut", "reveal", "matte", "hotel", "seaside", "travel", "deadpan", "comedy"],
  duration,
  poster: 6.35 / duration,
  timing: { fps: 60, marks },
  media: ["Rooms", "Pool", "Breakfast"],
  prepare: photos.prepare,
  defaults: props("Our room was / tiny. // The pool was / tidal. // Breakfast was / upstairs.", "We ate in bed.", "#000000", "#ffffff", "#ffffff"),
  samples: [
    [0.3 / duration, "Our room"],
    [1 / duration, "Hold the thought"],
    [1.9 / duration, "One room wide"],
    [4.6 / duration, "Behind the ladder"],
    [6.35 / duration, "Table for two"],
    [8.3 / duration, "Stay in bed"],
  ],
  cues: shots.map(({ cut }) => ({ at: cut / duration, sound: "shutter", gain: 0.1, pitch: -6 })),
  draw(c, t, p) {
    const s = t * duration + 1e-8
    ground(c, p.paper)
    if (s >= marks.close) {
      const size = fitted(c, p.subtitle, 94, 1320, type)
      set(c, p.subtitle, 800, baseline, size, p.ink, { ...type, align: "center" })
      return
    }

    const i = s < marks.second ? 0 : s < marks.third ? 1 : 2
    const { photo, phrase, cut, fade } = shots[i]
    const lines = p.title.split("//")
    const line = (lines[i] ?? lines[0]).trim()
    const split = line.includes("/") ? line.indexOf("/") : line.lastIndexOf(" ")
    const lead = split < 0 ? "" : line.slice(0, split).trim()
    const word = line.slice(split + 1).trim()
    const full = [lead, word].filter(Boolean).join(" ")
    const size = fitted(c, full, 94, 1320, type)
    const x = 800 - measure(c, full, size, type) / 2
    const end = x + (lead ? measure(c, lead + " ", size, type) : 0)
    const image = p.images?.[i] ?? photos.images[photo]
    const ladder = photo === "pool" && !p.images?.[i] && !!image
    const push = ladder ? step(s, cut, marks.ladder) : 0
    const scale = ladder ? 1.078 + 0.054 * push : 1
    const left = -38 * push
    if (s >= cut && image) cover(c, image, left, 0, 1600 * scale, 900 * scale)
    const pause = lead.lastIndexOf(" ")
    set(c, s < phrase && pause > 0 ? lead.slice(0, pause) : lead, x, baseline, size, p.ink, type)
    if (s >= cut) {
      c.save()
      if (ladder) {
        const mask = new Path2D()
        mask.rect(0, 0, 1600, 900)
        mask.addPath(new Path2D(rail), new DOMMatrix([scale, 0, 0, scale, left, 0]))
        c.clip(mask, "evenodd")
      }
      set(c, word, end, baseline, size, p.accent, type)
      c.restore()
    }
    alpha(c, step(s, fade, fade + 0.35), () => ground(c, p.paper))
  },
}
export default motion
