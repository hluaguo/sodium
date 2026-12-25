import type { Camera, FilmPlan, FilmShot } from "../shared/direct.ts"
import type { Cue } from "../shared/frame.ts"
import type { Ratio } from "../shared/framing.ts"

export type Screen = { width: number; height: number }
export type Launch = { name: string; line: string; screens: readonly Screen[]; ratio: Ratio }
export type Kind = "pictures" | "words"
type Sheet = Launch & { kind: Kind }
export type Film = {
  id: string
  name: string
  about: string
  look: (kind: Kind) => { name: string; line: string }
  plan: (sheet: Sheet) => Pick<FilmPlan, "duration" | "shots" | "sounds" | "poster"> & Partial<FilmPlan>
}
export const shapes: { ratio: Ratio; label: string }[] = [
  { ratio: "16:9", label: "Landscape" },
  { ratio: "1:1", label: "Square" },
  { ratio: "9:16", label: "Vertical" },
]
export const slots = ["Screen 1", "Screen 2"] as const

const asian = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u303f\uff00-\uffef]/u
const width = (text: string) => Array.from(text).reduce((sum, letter) => sum + (asian.test(letter) ? 2 : 1), 0)
const plain = (text: string) => text.replaceAll("/", "\u200a∕\u200a").replaceAll("|", "∣")
function pieces(text: string) {
  return text.split(/\s+/).flatMap((word) =>
    asian.test(word)
      ? Array.from(new Intl.Segmenter("zh", { granularity: "word" }).segment(word)).reduce<string[]>((all, { segment }) => {
          if (/^\p{P}+$/u.test(segment) && all.length) all[all.length - 1] += segment
          else all.push(segment)
          return all
        }, [])
      : [word],
  )
}
const join = (words: string[]) =>
  words.reduce((text, word) => text + (text && !(asian.test(text.at(-1)!) && asian.test(word[0]!)) ? " " : "") + word, "")
function groups(text: string, count: number) {
  const words = pieces(plain(text)).filter(Boolean)
  const rows: string[][] = []
  let left = words.reduce((sum, word) => sum + width(word), 0)
  while (words.length) {
    const goal = left / Math.max(1, count - rows.length)
    const row = [words.shift()!]
    let size = width(row[0]!)
    while (words.length && rows.length < count - 1 && size + width(words[0]!) / 2 <= goal) {
      size += width(words[0]!)
      row.push(words.shift()!)
    }
    if (rows.length === count) rows[count - 1]!.push(...row)
    else rows.push(row)
    left -= size
  }
  return rows.map(join)
}
const rowsFor = (text: string, ratio: Ratio, long: number) =>
  groups(text, Math.ceil(width(text) / (ratio === "16:9" ? long : ratio === "1:1" ? long * 0.7 : long * 0.5)))

function screens(sheet: Sheet, { caption = "", ...look }: { paper: string; ink: string; accent: string; caption?: string }): FilmShot[] {
  const marks = ["screens", "second"]
  const single = sheet.screens.length === 1
  const push = sheet.ratio === "16:9" ? [1.02, 1.1, 1.13] : [1, 1.04, 1.05]
  return sheet.screens.map(({ width, height }, i) => {
    const phone = height / width > 1.6 && height / width < 2.6
    const camera: Camera[] = single
      ? [
          { at: "screens", zoom: 1 },
          { at: "second-1f", zoom: push[0]!, ease: "linear" },
          { at: "second", zoom: push[1]! },
          { at: "name", zoom: push[2]!, ease: "linear" },
        ]
      : [
          { at: marks[i]!, zoom: 1 },
          { at: i ? "name" : "second", zoom: 1.05, ease: "linear" },
        ]
    return {
      id: slots[i]!.toLowerCase().replace(" ", "-"),
      name: slots[i],
      use: phone ? "phone-screen" : "browser-scroll",
      at: marks[i]!,
      from: phone ? 0.03 : 0.02,
      to: 0.97,
      pins: phone ? [{ frame: 0.2, on: marks[i] + "+0.6s" }] : [],
      images: [slots[i]!],
      gain: 0,
      camera,
      props: phone
        ? { ...look, title: caption, subtitle: "" }
        : { ...look, title: "$title", subtitle: caption },
    }
  })
}
const every = (count: number, sound: (i: number) => Omit<Cue, "at">, from = 0, step = 1) =>
  Array.from({ length: Math.ceil((count - from) / step) }, (_, i) => ({ at: from + i * step + "b", ...sound(i) }))

const beat: Film = {
  id: "on-the-beat",
  name: "On the beat",
  about: "One word a beat, then your app.",
  look: (kind) => ({ name: "name+2b", line: kind === "pictures" ? "screens-2f" : "name-2f" }),
  plan(sheet) {
    const { name, line, ratio, kind } = sheet
    const beats = kind === "pictures" ? 8 : 12
    const total = kind === "pictures" ? 22 : 18
    const title = rowsFor(name, ratio, 18)
    const words = groups(line.replace(/(^|\s)[/|·•–—-]+(?=\s|$)/g, " ").trim() || "Say hello to", beats)
    const joined = kind === "words" && title.length === 1
    const pins = words.slice(1).map((_, i) => Math.round(((i + 1) * beats) / words.length))
    if (joined) {
      words.push(plain(name))
      pins.push(beats)
    }
    const cuts = kind === "pictures" ? ["screens", "second", "name"] : ["name"]
    return {
      duration: total + "b",
      bpm: 128,
      marks: { ...(kind === "pictures" ? { screens: "8b", second: "12b" } : {}), name: total - 6 + "b" },
      poster: "name+2b",
      shots: [
        {
          id: "line",
          name: "Say the line",
          use: "one-word",
          at: 0,
          gain: 0,
          props: { title: words.join(" / ") },
          pins: pins.map((on, i) => ({ frame: ((i + 1) / words.length) * 0.875 + 0.0001, on: on + "b" })),
        },
        ...screens(sheet, { paper: "#f7c948", ink: "#1c1c84", accent: "#5b3a00" }),
        ...(joined
          ? []
          : [
              {
                id: "name",
                name: "Say the name",
                use: title.length > 1 ? "picture-headline" : "one-word",
                at: "name",
                gain: 0,
                props: { title: title.join(" | "), paper: kind === "words" ? "#1c1c84" : "#111111", ink: "#f3f0e6" },
              },
            ]),
      ],
      sounds: [
        ...every(total - 3, () => ({ sound: "kick", gain: 0.55 })),
        ...every(total - 3, () => ({ sound: "clap", gain: 0.3 }), 1, 2),
        ...every(total - 4, () => ({ sound: "hat", gain: 0.2 }), 0.5),
        ...every(total - 4, (i) => ({ sound: "bass", note: [36, 36, 39, 34][i % 4], gain: 0.4 }), 0.75, 2),
        ...cuts.map((at) => ({ at, sound: "impact" as const, gain: 0.34 })),
        { at: "name", sound: "chord", note: 48, length: 2.6, gain: 0.34, room: 0.4 },
      ],
    }
  },
}

const loud: Film = {
  id: "out-loud",
  name: "Out loud",
  about: "Your name, shouted off a 1924 poster.",
  look: () => ({ name: "screens-0.4s", line: "screens-0.4s" }),
  plan(sheet) {
    const { name, line, ratio, kind } = sheet
    const last = kind === "pictures" ? 9 : 7.4
    const art = { title: "$title", subtitle: "$subtitle" }
    const middle =
      kind === "pictures"
        ? screens(sheet, { paper: "#d1261c", ink: "#f3ead6", accent: "#3d0805", caption: line })
        : [
            {
              id: "line",
              name: "Say the line",
              use: "picture-headline",
              at: "screens",
              gain: 0,
              props: { title: rowsFor(line || name, ratio, 20).join(" | "), paper: "#d1261c", ink: "#f3ead6" },
            },
          ]
    middle[0]!.enter = { use: "paper-tear", length: "0.9s" }
    return {
      duration: last + 2.8,
      marks: { shout: 1, screens: 4.4, ...(kind === "pictures" ? { second: 6.8 } : {}), name: last },
      poster: 4,
      shots: [
        { id: "shout", name: "Shout the name", use: "loudhailer", at: 0, to: 0.82, props: art },
        ...middle,
        { id: "name", name: "Shout it again", use: "loudhailer", at: "name", from: 0.15, to: 1, props: art },
      ],
      sounds: [
        ...(kind === "pictures" ? [{ at: "second", sound: "latch" as const, gain: 0.4 }] : []),
        { at: "name", sound: "impact", gain: 0.5 },
      ],
    }
  },
}

const on: Film = {
  id: "switched-on",
  name: "Switched on",
  about: "Flip a switch and the name appears.",
  look: () => ({ name: "switch+2.4s", line: "switch+2.4s" }),
  plan(sheet) {
    const { name, kind } = sheet
    const art = { title: "Meet / " + plain(name), subtitle: "$subtitle" }
    const pictures = kind === "pictures"
    return {
      duration: pictures ? 12 : 7.4,
      marks: { switch: 1.6, open: 1.95, ...(pictures ? { screens: 5.4, second: 7.6, name: 9.8 } : {}) },
      poster: 4,
      shots: [
        { id: "meet", name: "Switch it on", use: "out-of-office", at: 0, to: pictures ? 0.9 : 1, props: art, pins: pictures ? [] : [{ frame: 0.85, on: 5.1 }] },
        ...(pictures
          ? [
              ...screens(sheet, { paper: "#cfdcea", ink: "#22262a", accent: "#22304a" }),
              { id: "name", name: "Hold the name", use: "out-of-office", at: "name", from: 0.72, to: 1, gain: 0, props: art },
            ]
          : []),
      ],
      sounds: [
        { at: "open", sound: "pad", note: 57, length: 3.4, gain: 0.3, room: 0.6 },
        { at: "open+0.2s", sound: "keys", note: 69, gain: 0.26, room: 0.4 },
        { at: "open+0.5s", sound: "keys", note: 73, gain: 0.24, room: 0.4 },
        { at: "open+0.8s", sound: "keys", note: 76, gain: 0.24, room: 0.4 },
        ...(pictures
          ? ([
              { at: "screens", sound: "keys", note: 66, gain: 0.3, room: 0.4 },
              { at: "screens", sound: "pad", note: 54, length: 4, gain: 0.26, room: 0.6 },
              { at: "second", sound: "keys", note: 71, gain: 0.3, room: 0.4 },
              { at: "name", sound: "keys", note: 69, gain: 0.3, room: 0.5 },
              { at: "name", sound: "pad", note: 57, length: 2.2, gain: 0.3, room: 0.6 },
            ] as const)
          : []),
      ],
    }
  },
}

const sea: Film = {
  id: "at-sea",
  name: "At sea",
  about: "A quiet film title over open water.",
  look: (kind) => ({ name: kind === "pictures" ? "name+1.5s" : "4s", line: kind === "pictures" ? "name+1.5s" : "4s" }),
  plan(sheet) {
    const pictures = sheet.kind === "pictures"
    const ink = "#24303d"
    return {
      duration: pictures ? 13 : 9,
      ...(pictures && { marks: { screens: 5, second: 7.4, name: 9.8 } }),
      poster: 4,
      shots: [
        {
          id: "title",
          name: "Open on water",
          use: "film-title",
          at: 0,
          to: pictures ? 0.5 : 0.9,
          props: { title: "$title", subtitle: pictures ? "" : "$subtitle", ink },
        },
        ...(pictures
          ? [
              ...screens(sheet, { paper: "#0c1216", ink: "#fffaf2", accent: "#4d6a75" }),
              {
                id: "name",
                name: "Return to the sea",
                use: "film-title",
                at: "name",
                from: 0.55,
                to: 0.87,
                gain: 0,
                props: { title: "$title", subtitle: "$subtitle", ink },
              },
            ]
          : []),
      ],
      sounds: pictures
        ? [
            { at: "screens", sound: "pad", note: 40, length: 5, gain: 0.3, room: 0.7 },
            { at: "second", sound: "sub", note: 33, gain: 0.3 },
            { at: "name", sound: "sweep", pitch: -16, length: 3.4, gain: 0.2, pan: 0.4, endPan: -0.2 },
            { at: "name", sound: "pad", note: 45, length: 3.4, gain: 0.3, room: 0.7 },
          ]
        : [],
    }
  },
}

export const launches: readonly Film[] = [beat, loud, on, sea]
export const kindOf = (launch: Pick<Launch, "screens">): Kind => (launch.screens.length ? "pictures" : "words")

export function launchPlan(film: Film, launch: Launch): FilmPlan {
  const count = launch.screens.length
  const cover = { fit: "cover" as const }
  return {
    version: 1,
    id: film.id,
    name: film.name,
    fps: 30,
    defaults: { title: launch.name, subtitle: launch.line },
    ...(count ? { media: slots.slice(0, count) } : {}),
    formats: { "1:1": cover, "9:16": cover },
    ...film.plan({ ...launch, kind: kindOf(launch) }),
  }
}
