import { takeClock, timebase, type FilmPlan, type Time, type RecordedTake } from "./direct.ts"
import { cli } from "./command.ts"
import { fields, settings } from "./recipes.ts"
import { mix, type FrameProps, type Motion } from "./frame.ts"

export type BackboneOptions = {
  id?: string
  name?: string
  duration?: number
  fps?: number
  props?: Partial<Omit<FrameProps, "images" | "span">>
  /** Move gestures in film time. Offsets can refer to other gestures. */
  marks?: Record<string, Time>
  /** Play another piece inside a named recording slot for the life of that slot. */
  fill?: Record<string, Pick<Motion, "id" | "music">>
}
type Source = Motion & { plan?: FilmPlan }
const stamp = (n: number) => Number(n.toFixed(9))
const moment = (time: number, fps: number): Time =>
  Math.abs(time * fps - Math.round(time * fps)) < 1e-7 ? Math.round(time * fps) + "f" : stamp(time)

/** Get the native edit list without constructing a canvas or loading any assets. */
export function backboneInfo(piece: Source) {
  if (!piece.timing) return
  const { fps, windows = {} } = piece.timing
  const marks: Record<string, Time> = { ...piece.timing.marks }
  marks.end = moment(piece.duration, fps)
  const takes: Record<string, RecordedTake> = { ...piece.plan?.takes }
  for (const [name, [at, until]] of Object.entries(windows)) takes[name] = { at, until }
  return {
    id: piece.id,
    description: piece.description,
    fps,
    marks,
    media: piece.media ?? [],
    takes,
    command: cli + " backbone " + piece.id,
  }
}

/** Bind the same per-input clock when a motion is used directly, without a film. */
export function withTakeClock<T extends Motion>(piece: T): T {
  const native = backboneInfo(piece)
  if (!native) return piece
  return { ...piece, sourceTime: takeClock(native, piece.duration, timebase(native).read) }
}

/** Create an ordinary, inspectable film. A pin moves the illustration, audio
 * and review frames together. Each supplied take starts on its own clock. */
export function backbone(piece: Source, options: BackboneOptions = {}): FilmPlan {
  const native = backboneInfo(piece)
  if (!native) throw new Error("Choose a timed piece from sodium frames backbone.")
  const original = timebase(native)
  const fps = options.fps ?? native.fps
  const duration = options.duration ?? piece.duration
  if (!Number.isFinite(duration) || duration <= 0) throw new Error("Choose a positive duration in seconds.")
  const marks: Record<string, Time> = {}
  for (const [name, seconds] of Object.entries(original.marks)) {
    marks[name] =
      duration === piece.duration && fps === native.fps
        ? native.marks[name]
        : moment((seconds * duration) / piece.duration, fps)
  }
  for (const [name, value] of Object.entries(options.marks ?? {})) {
    if (!Object.hasOwn(marks, name))
      throw new Error("Unknown action “" + name + "”. Choose " + Object.keys(marks).join(", ") + ".")
    marks[name] = value
  }
  const target = timebase({ fps, marks })
  const anchors = [
    { on: "start", from: 0, to: 0 },
    ...Object.keys(original.marks).map((on) => ({
      on,
      from: original.marks[on],
      to: target.marks[on],
    })),
  ]
  for (const [i, row] of anchors.entries()) {
    if (i && row.to <= anchors[i - 1].to)
      throw new Error("Put " + row.on + " after " + anchors[i - 1].on + " in the edit.")
  }
  const remap = (point: number) => {
    const at = point * piece.duration
    const i = anchors.findIndex((a) => a.from >= at - 1e-9)
    if (i < 0) return "end"
    if (i === 0) return 0
    const a = anchors[i - 1],
      b = anchors[i]
    if (Math.abs(b.from - at) < 1e-8) return b.on
    return moment(mix(a.to, b.to, (at - a.from) / (b.from - a.from)), fps)
  }
  const plates = { ...piece.plan?.plates }
  for (const [key, fill] of Object.entries(options.fill ?? {})) {
    if (!native.media.includes(key))
      throw new Error(
        "Unknown input “" + key + "”. Choose " + (native.media.join(", ") || "a piece with media slots") + ".",
      )
    if (fill.music) throw new Error("Choose a visual piece to fill " + key + ".")
    const take = native.takes[key]
    plates[key] = { use: fill.id, play: { at: take?.at ?? 0, until: take?.until ?? "end" } }
  }
  const defaults = settings({ ...piece.defaults, ...options.props })
  const media = native.media
  return {
    ...piece.plan,
    version: 1,
    id: options.id ?? piece.id + "-edit",
    name: options.name ?? piece.name,
    description: piece.description,
    defaults,
    duration: "end",
    fps,
    marks,
    poster: remap(piece.poster),
    ...(media.length ? { media } : {}),
    ...(Object.keys(plates).length ? { plates } : {}),
    ...(Object.keys(native.takes).length ? { takes: native.takes } : {}),
    samples: piece.samples.map(([t, label]) => [remap(t), label]),
    shots: piece.plan?.shots ?? [
      {
        id: piece.id,
        use: piece.id,
        name: piece.name,
        at: 0,
        props: Object.fromEntries(fields.map((k) => [k, "$" + k])),
        ...(media.length ? { images: media } : {}),
        pins: anchors.slice(1, -1).map(({ on, from }) => ({ on, frame: from / piece.duration })),
      },
    ],
  }
}
