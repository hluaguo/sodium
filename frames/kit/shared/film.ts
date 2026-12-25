import type { Caption } from "./captions.ts"
import type { CursorTrack } from "./cursor.ts"
import { direct, sourceFrame, timebase, type Camera, type DirectedFilm, type FilmLayer, type FilmPlan, type FilmShot, type Placement } from "./direct.ts"
import { clamp, type Cue, type Field, type FrameProps, type Motion, type Piece } from "./frame.ts"
import type { Format, Ratio } from "./framing.ts"

type Offset = `${number}${"s" | "f" | "b"}`
export type Span = number | Offset
export type Time<Name extends string = never> = Span | Name | `${Name}${"+" | "-"}${Offset}`
type MarkIn<T extends string> = string extends T
  ? never
  : T extends Offset
  ? never
  : T extends `${infer Name}+${Offset}`
    ? Name
    : T extends `${infer Name}-${Offset}`
      ? Name
      : T
type InputIn<R extends string> = string extends R ? never : R extends `@${infer Name}` ? Name : never
type Moment<S extends string> = NoInfer<S> | "start" | "poster" | "end" | number
type Look<F extends string> = { [Name in F]?: string }
type Of<F extends string, M extends string, S extends string> = Piece<{ field: F; media: M; moment: S }>

export type Clip<T extends string = string> = { file: string | URL | File; from?: number; to?: number; pins?: { [second: number]: number | T } }
export type Capture<T extends string = string> = { capture: T; at?: number | T }
export type Source<T extends string = string, R extends string = string> = R | URL | File | Motion | Shot | Clip<T> | Capture<T>

type Aim<At, Key extends { focus?: [number, number] }> = readonly (Omit<Key, "at" | "focus"> & { at: At; focus?: readonly [number, number] })[]
type Timing<T extends string, EF extends string> = {
  name?: string
  length?: Span
  at?: number | T
  enter?: { use: Of<EF, string, string>; length: Span; gain?: number } & Look<NoInfer<EF>>
  camera?: Aim<number | T, Camera>
  cursor?: CursorTrack<number | T>
  gain?: number
}
type Playing<T extends string, S extends string, OF extends string, OS extends string> = {
  from?: Moment<S>
  to?: Moment<S>
  frame?: Moment<S>
  pins?: { [Name in S]?: number | T | readonly (number | T)[] } & { [point: number]: number | T | readonly (number | T)[] }
  object?: { use: Of<OF, string, OS>; frame?: Moment<OS>; to?: Moment<OS>; turn?: number; scale?: number } & Look<NoInfer<OF>>
}
type Loose = Timing<string, Field> &
  Playing<string, string, Field, string> &
  Look<Field | "target"> & { media?: Record<string, Source> }

export type Shot<Mark extends string = string, Input extends string = string> = {
  readonly names?: { mark: Mark; input: Input }
  use: Motion | string | Draw
  options: Loose
}
export type Scene<M extends string = string> = FrameProps & {
  length: number
  progress: number
  span: number
  media: { [Name in M]?: CanvasImageSource }
}
export type Draw<M extends string = string> = (c: CanvasRenderingContext2D, t: number, scene: Scene<M>) => void
type Place = Partial<Omit<Placement, "at">>
type Placed<T extends string> = Place & Pick<FilmLayer, "mask" | "blend"> & { at: number | T; poses?: readonly (Place & { at: number | T })[] }
export type Layer<Mark extends string = string, Input extends string = string> = {
  readonly names?: { mark: Mark; input: Input }
  shot: Shot
  place: Placed<string>
}

export function shot<
  T extends string,
  R extends string,
  F extends string = never,
  M extends string = never,
  S extends string = never,
  EF extends string = never,
  OF extends string = never,
  OS extends string = never,
>(
  use: Of<F, M, S> | R,
  options: Timing<T, EF> & Playing<T, S, OF, OS> & Look<NoInfer<F>> & { media?: { [Name in M]?: Source<T, R> } } = {},
): Shot<NoInfer<MarkIn<T>>, NoInfer<InputIn<R>>> {
  return { use, options: options as Loose }
}

export function scene<T extends string, R extends string, M extends string = never, EF extends string = never>(
  draw: Draw<M>,
  options: Timing<T, EF> & { length: Span; media?: { [Name in M]: Source<T, R> } },
): Shot<NoInfer<MarkIn<T>>, NoInfer<InputIn<R>>> {
  return { use: draw as Draw, options: options as Loose }
}

export function layer<Mark extends string, Input extends string, T extends string>(
  source: Shot<Mark, Input>,
  place: Placed<T>,
): Layer<NoInfer<Mark | MarkIn<T>>, NoInfer<Input>> {
  return { shot: source, place }
}

type At<N extends string, Item> = Omit<Item, "at"> & { at: Time<N> }
type FilmOptions<Id extends string, M extends string, I extends string, N extends string> = Look<Field> & {
  name: string
  id?: string
  description?: string
  fps?: number
  bpm?: number
  shots: { [Name in Id]: Shot<N, NoInfer<I>> }
  marks?: { [Name in M]: Time<N> }
  media?: { [Name in I]: Source }
  layers?: Record<string, Layer<N, NoInfer<I>>>
  captions?: readonly (Omit<At<N, Caption>, "until" | "words"> & { until?: Time<N>; words?: Time<N>[] })[]
  sounds?: readonly At<N, Cue>[]
  music?: Omit<NonNullable<FilmPlan["music"]>, "rules" | "cuts"> & { rules: readonly Motion[]; cuts?: readonly Time<N>[] }
  effects?: number
  musicGain?: number
  poster?: Time<N>
  samples?: readonly [Time<N>, string][]
  formats?: { [Shape in Ratio]?: Omit<Format, "camera"> & { camera?: Aim<Time<N>, NonNullable<Format["camera"]>[number]> } }
}
export type Film<Mark extends string = string> = Omit<DirectedFilm, "time" | "trace"> &
  Of<Field, string, string> & {
    time(at: Time<Mark>): number
    trace(at: Time<Mark>): ReturnType<DirectedFilm["trace"]>
  }

const looks = ["title", "subtitle", "paper", "ink", "accent", "target"] as const
const words = [
  "name", "length", "at", "enter", "camera", "cursor", "gain", "from", "to", "frame", "pins", "object", "media",
]
const offset = /^-?(?:\d+(?:\.\d+)?|\.\d+)[sfb]$/
const video = /\.(?:mp4|webm|m4v)(?:[?#]|$)|^data:video\//i
const fail = (message: string): never => {
  throw new Error("Sodium Frames · " + message)
}
const list = (names: readonly string[]) => names.join(", ") || "nothing"
const stamp = (n: number) => Number(n.toFixed(12))
const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
const isFile = (source: unknown): source is string | URL | File =>
  typeof source === "string" || source instanceof URL || (typeof File !== "undefined" && source instanceof File)
const compact = <T extends object>(values: T) =>
  Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined)) as T

function shift(base: string, by: Span) {
  if (!by) return base
  const text = typeof by === "number" ? stamp(by) + "s" : by
  return base + (text.startsWith("-") ? text : "+" + text)
}
function within(base: string, at: number | string) {
  return typeof at === "number" || offset.test(at) ? shift(base, at as Span) : at
}
const art = (options: Look<(typeof looks)[number]>) => {
  const props = Object.fromEntries(looks.flatMap((name) => (options[name] === undefined ? [] : [[name, options[name]]])))
  return Object.keys(props).length ? { props } : {}
}
type Played = Pick<FilmShot, "use" | "props" | "images" | "from" | "to" | "pins" | "gain" | "object"> & { frame?: number | string }

export function film<const Id extends string, const M extends string = never, const I extends string = never>(
  options: FilmOptions<Id, M, I, NoInfer<Id | M>>,
): Film<Id | M> {
  const { name, shots, layers = {}, marks = {}, media = {}, music, fps = 30, bpm = 120 } = options as unknown as FilmOptions<
    string, string, string, string
  >
  const ids = Object.keys(shots)
  if (!ids.length) fail("Give the film at least one shot.")
  const pieces = new Map<string, Motion>()
  const plan: FilmPlan = {
    version: 1,
    id: options.id ?? (slug(name) || "film"),
    name,
    ...compact({ description: options.description }),
    duration: 0,
    fps,
    bpm,
    marks: {},
    media: [],
    takes: {},
    plates: {},
    shots: [],
  }
  const inputs = plan.media!, takes = plan.takes!, plates = plan.plates!
  const files: (string | URL | File | null)[] = []
  const spans = timebase({ fps, bpm })

  const keep = (piece: Motion) => {
    const known = pieces.get(piece.id)
    if (known && known.draw !== piece.draw) fail("Two different pieces are called “" + piece.id + "”. Rename one.")
    pieces.set(piece.id, piece)
    return piece.id
  }
  const natural = (id: string, { use, options: own }: Shot) => {
    if (own.length !== undefined) return own.length
    if (typeof use !== "object" || own.frame !== undefined) return fail("Give “" + id + "” a length, such as length: 3.")
    const [from, to] = [sourceFrame(use, own.from ?? 0), sourceFrame(use, own.to ?? 1)]
    return stamp(use.duration * Math.abs(to - from)) || use.duration
  }
  const halfway = (item?: Shot) => (item?.options.enter ? spans.read(item.options.enter.length) / 2 : 0)

  let last = ""
  for (const [i, id] of ids.entries()) {
    if (!/^[a-z][\w-]*$/i.test(id)) fail("Start the shot name “" + id + "” with a letter and use letters, digits or dashes.")
    if (Object.hasOwn(marks, id)) fail("“" + id + "” names both a shot and a mark. Rename the mark.")
    const at = shots[id].options.at
    const before = ids[i - 1]
    if (!i && (at || shots[id].options.enter)) fail("The first shot starts at 0 and has nothing to enter from.")
    if (i && at !== undefined && shots[before].options.length !== undefined)
      fail("“" + id + "” has its own at, so leave the length out of “" + before + "”.")
    plan.marks![id] = !i ? 0 : at === undefined ? shift(before, natural(before, shots[before])) : at
    last = id
  }
  const end = shift(last, natural(last, shots[last]))
  plan.duration = end
  Object.assign(plan.marks!, marks)
  const clock = timebase(plan)

  type Stretch = { id: string; base: string; start: string; until: string; lead: number }
  const fresh = (label: string) => {
    let name = label.replaceAll("=", "-") || "picture"
    for (let i = 2; inputs.includes(name) || Object.hasOwn(plates, name) || Object.hasOwn(media, name); i++) name = label + "-" + i
    return name
  }
  const recording = (label: string, { from, to, pins }: Omit<Clip, "file">, { base, start, until }: Stretch) => {
    takes[label] = compact({
      at: start,
      until,
      from,
      to,
      pins: pins && Object.entries(pins).map(([second, at]) => ({ on: within(base, at), second: Number(second) })),
    })
  }
  const titleOf = (file: string | URL | File) => {
    const path = file instanceof URL ? file.pathname : typeof file === "string" ? file : file.name
    return path.startsWith("data:") ? "picture" : decodeURIComponent(path.replace(/[?#].*$/, "").split("/").at(-1)!.replace(/\.[^.]+$/, ""))
  }
  const seen = new Map<string | File, string>()
  const waiting = new Map<string, Omit<Clip, "file">>()
  const isVideo = (file: string | URL | File) => (typeof file === "string" || file instanceof URL ? video.test(String(file)) : file.type.startsWith("video/"))
  const open = (label: string, file: string | URL | File) => {
    inputs.push(label)
    files.push(file)
    return label
  }

  function sourceName(source: Source, hint: string, place: Stretch): string {
    if (typeof source === "string" && source.startsWith("@")) {
      const input = source.slice(1)
      if (!Object.hasOwn(media, input)) fail("“" + source + "” is not in the film’s media. It has " + list(Object.keys(media)) + ".")
      const trim = waiting.get(input)
      if (trim) recording(input, trim, place)
      waiting.delete(input)
      return input
    }
    const file = isFile(source) ? source : "file" in source ? source.file : undefined
    if (file !== undefined) {
      const trim = isFile(source) ? {} : (source as Clip)
      if (isVideo(file)) {
        const label = open(fresh(titleOf(file)), file)
        recording(label, trim, place)
        return label
      }
      const key = file instanceof URL ? file.href : file
      const label = seen.get(key) ?? open(fresh(titleOf(file)), file)
      seen.set(key, label)
      return label
    }
    const plain = "use" in (source as Shot) ? (source as Shot).use : undefined
    if (typeof plain === "string") return sourceName(plain, hint, place)
    const label = fresh(hint)
    plate(label, source as Shot | Motion | Capture, place)
    return label
  }
  function plate(label: string, source: Shot | Motion | Capture, place: Stretch) {
    if ("capture" in source) {
      plates[label] = compact({ capture: source.capture, at: source.at })
      return
    }
    const item: Shot = "use" in source ? source : { use: source, options: {} }
    const { gain, from, to, frame, pins, ...rest } = playing(label, item, place)
    plates[label] = compact({
      ...rest,
      ...(item.options.frame === undefined ? { play: compact({ at: place.start, until: place.until, from, to, pins, gain }) } : { frame }),
    })
  }

  function playing(id: string, { use, options: own }: Shot, place: Stretch): Played {
    const { base, lead } = place
    if (typeof use === "string") {
      const input = sourceName(use, id, place)
      return { use: "@" + input, gain: own.gain }
    }
    const slots = typeof use === "function" ? Object.keys(own.media ?? {}) : (use.media ?? [])
    const title = typeof use === "function" ? "“" + id + "”" : use.name
    const fields: readonly string[] = typeof use === "function" ? [] : [...(use.fields ?? looks.slice(0, 5)), ...(use.defaults.target ? ["target"] : [])]
    for (const key of Object.keys(own))
      if (!words.includes(key) && !fields.includes(key)) fail(title + " has no “" + key + "”. It takes " + list(fields) + ".")
    const given = own.media ?? {}
    for (const key of Object.keys(given))
      if (!slots.includes(key)) fail(title + " has no media called “" + key + "”. It takes " + list(slots) + ".")
    const count = Math.max(0, ...slots.map((slot, i) => (given[slot] === undefined ? 0 : i + 1)))
    const images = slots.slice(0, count).map((slot) => {
      if (given[slot] !== undefined) return sourceName(given[slot], slot, { ...place, id })
      const empty = fresh(slot)
      inputs.push(empty)
      files.push(null)
      return empty
    })
    const drawn = typeof use === "function"
    const piece = drawn ? sketch(id, use, slots, clock.read(place.start), clock.read(place.until), lead) : use
    if (own.frame !== undefined && (own.from ?? own.to ?? own.pins) !== undefined) fail("Choose frame or from, to and pins on “" + id + "”.")
    const pins = Object.entries(own.pins ?? {}).flatMap(([point, at]) =>
      [at].flat().map((when) => ({ frame: /^\d*\.?\d+$/.test(point) ? Number(point) : point, on: within(base, when as string | number) })),
    )
    const cast = own.object
    return compact({
      use: keep(piece),
      ...(drawn ? { props: Object.fromEntries(looks.slice(0, 5).map((key) => [key, "$" + key])) } : art(own)),
      images: images.length ? images : undefined,
      from: own.from,
      to: own.to,
      frame: own.frame,
      pins: pins.length ? pins : undefined,
      gain: own.gain,
      object: cast && compact({ use: keep(cast.use), frame: cast.frame, to: cast.to, turn: cast.turn, scale: cast.scale, ...art(cast) }),
    })
  }
  const held = ({ frame, ...rest }: Played) => (frame === undefined ? rest : { ...rest, from: frame, to: frame })

  for (const [input, source] of Object.entries(media)) {
    const item = source as Source
    const trim = !isFile(item) && "file" in item ? item : undefined
    const file = isFile(item) ? item : trim?.file
    if (file !== undefined) {
      open(input, file)
      if (isVideo(file)) waiting.set(input, trim ?? {})
      continue
    }
    inputs.push(input)
    files.push(null)
    const own = "options" in (item as Shot) ? (item as Shot).options : {}
    const base = own.at === undefined ? "0s" : typeof own.at === "number" ? own.at + "s" : own.at
    const until = own.length === undefined ? end : shift(base, own.length)
    plate(input, item as Shot | Motion | Capture, { id: input, base, start: base, until, lead: 0 })
  }

  for (const [i, id] of ids.entries()) {
    const item = shots[id], next = ids[i + 1]
    const { enter, camera, cursor, name: label } = item.options
    const lead = halfway(item), tail = halfway(shots[next])
    const place = { id, base: id, start: shift(id, -lead), until: next ? shift(next, tail) : end, lead }
    const { use: through, length, gain, ...look } = enter ?? {}
    plan.shots.push(
      compact({
        id,
        name: label,
        at: i ? id : 0,
        ...held(playing(id, item, place)),
        enter: through && compact({ use: keep(through), length: length!, gain, ...art(look) }),
        camera: camera?.map((key) => ({ ...key, at: within(id, key.at) })),
        cursor: cursor && { ...cursor, keys: cursor.keys.map((key) => ({ ...key, at: within(id, key.at) })) },
      }) as FilmShot,
    )
  }
  const overlays = Object.entries(layers).map(([id, { shot: item, place }]) => {
    const { at, poses = [], mask, blend, ...first } = place
    const base = typeof at === "number" ? at + "s" : at
    const until = shift(base, natural(id, item))
    let pose: Place = { x: 0.5, y: 0.5, width: 1, ...first }
    const track = [{ at: 0, ...first }, ...poses].map(({ at: when, ...change }) => {
      pose = { ...pose, ...change }
      return { at: within(base, when), ...pose }
    })
    return compact({ id, at: base, until, ...held(playing(id, item, { id, base, start: base, until, lead: 0 })), poses: track, mask, blend }) as FilmLayer
  })
  const defaults = art(options as Look<Field>).props
  Object.assign(
    plan,
    compact({
      defaults,
      layers: overlays.length ? overlays : undefined,
      captions: options.captions,
      sounds: options.sounds,
      music: music && { ...music, rules: music.rules.map(keep) },
      effects: options.effects,
      musicGain: options.musicGain,
      poster: options.poster,
      samples: options.samples,
      formats: options.formats,
    }),
  )
  for (const key of ["media", "takes", "plates"] as const) if (!Object.keys(plan[key]!).length) delete plan[key]
  return Object.assign(direct(plan, [...pieces.values()]), { files }) as unknown as Film<Id | M>
}

function sketch(id: string, draw: Draw, media: string[], start: number, end: number, lead: number): Motion {
  const span = end - start
  return {
    id: "scene:" + id,
    name: id,
    layer: "Motions",
    description: "",
    tags: [],
    duration: span,
    poster: 0.5,
    media,
    defaults: { title: "", subtitle: "", paper: "#ffffff", ink: "#111111", accent: "#111111" },
    samples: [],
    cues: [],
    draw(c, progress, props) {
      const t = Math.max(0, Number((progress * span - lead).toFixed(9)))
      const length = span - lead
      const pictures = Object.fromEntries(media.flatMap((name, i) => (props.images?.[i] ? [[name, props.images[i]]] : [])))
      draw(c, t, { ...props, span: props.span ?? 1600, length, progress: clamp(t / length), media: pictures })
    },
  }
}
