import type { Layer } from "./layers.ts"
import type { Time } from "./direct.ts"

export type Field = "title" | "subtitle" | "paper" | "ink" | "accent"
export type Timing = {
  fps: number
  marks: Record<string, Time>
  windows?: Record<string, [from: Time, until: Time]>
}
export type Sound =
  | "tick" | "press" | "pop" | "paper" | "sweep" | "rise" | "impact" | "chord" | "bell" | "rewind"
  | "switch" | "shutter" | "latch" | "gear" | "motor" | "glass" | "coin"
  | "brush" | "fold" | "tear" | "roll" | "drop" | "fizz" | "static" | "dust"
  | "pluck" | "fuzz" | "keys" | "bass" | "pad" | "arcade" | "kick" | "snare" | "hat"

  | "marimba" | "reed" | "brass" | "strings" | "organ" | "sub" | "shaker" | "conga" | "clap" | "flute" | "saw"
export type Stem = "drums" | "bass" | "harmony" | "melody" | "texture"
export type MusicBrief = {
  duration: number
  /** Tempo in quarter notes per minute. */
  bpm: number
  /** MIDI tonic and ascending semitone offsets within an octave. */
  root: number
  scale: readonly number[]
  /** Both motif and progression use zero-based scale degrees. */
  motif: readonly number[]
  progression: readonly number[]
  /** Picture edits and gestures, in seconds. */
  cuts: readonly number[]
  density: number
  seed: number
  meter: number
  /** Length of the first step of a swung pair. */
  swing?: number
  /** Independent pulse count for a cross-rhythm. */
  pulses?: number
  /** Optional override per role, e.g. { harmony: "strings" }. */
  voices: Partial<Record<Stem, Sound>>
}
export type Music = {
  role: Stem
  voices: Sound[]
  inputs: string[]
  prompt: string
  write: (brief: MusicBrief) => Cue[]
}
export type Cue = {
  /** Optional part for a stem export. Unassigned foley stays with the picture. */
  stem?: Stem
  /** Normalized in a motion. compose() accepts seconds when authoring a sequence. */
  at: number
  sound: Sound
  /** Reverse the generated sound in place before panning. */
  reverse?: boolean
  /** Pitch sweep in semitones over the sounding length. */
  bend?: number
  gain?: number
  /** Semitones relative to the instrument or the specified MIDI note. */
  pitch?: number
  /** MIDI note, where 60 is middle C. */
  note?: number
  /** Voice length in seconds, independent of the position in the cut. */
  length?: number
  /** Stereo positions range from -1 (left) to 1 (right). */
  pan?: number
  endPan?: number
  /** Send to the stereo room, from 0 (dry) to 1. */
  room?: number
}
export type FrameProps = {
  title: string
  subtitle: string
  accent: string
  ink: string
  paper: string
  /** Normalized left,top,width,height of the software control in the screen. */
  target?: string
  images?: readonly CanvasImageSource[]
  span?: number
}
/** Geometry is fitted to a box in the local coordinates of a moving group. */
export type ObjectPose = { turn?:number; scale?:number }
export type ObjectSlot = {
  name:string
  size:[number,number,number]
  load:(source:ArrayBuffer,pose?:ObjectPose)=>Promise<void>
  pose:(settings:ObjectPose)=>void
  reset:()=>void
}
export type Splice = { from?: string; props: Partial<Omit<FrameProps, "images" | "span">> }
export type Motion = {
  id: string
  name: string
  layer: Layer
  timing?: Timing
  fields?: readonly Field[]
  splice?: { open?: Splice; close?: Splice }
  description: string
  tags: string[]
  duration: number
  poster: number
  defaults: FrameProps
  music?: Music
  /** Editable product geometry at a normalized time. */
  objects?:Record<string,ObjectSlot>
  model?: {
    format:"glb"
    slot?:ObjectSlot
    /** Synchronous access to a posed source, without the set or camera. */
    geometry?:(progress:number,props:FrameProps)=>unknown
    cast?:(subject:Motion,settings:ObjectPose&{from:number;to:number})=>
      (progress:number,props:FrameProps,render:()=>void)=>void
    binary:(t:number,props:FrameProps,motion?:{duration:number;fps?:number;name?:string})=>Promise<ArrayBuffer>
  }
  /** Optional labels, in the order expected by props.images. */
  media?: string[]
  /** Map the film clock to a recording's own seconds. */
  sourceTime?: (input:string,seconds:number)=>number
  /** Pictures and recordings in the order of media, set by film(). */
  files?: readonly (string|URL|File|null)[]
  /** Absolute instants needed by frozen shots using a recording. */
  captureTimes?: number[]
  /** Source pieces used by a larger composition, in order of appearance. */
  parts?: string[]
  /** Normalized start time and title of each shot. */
  chapters?: [number, string][]
  /** Optional live destination demonstrated by a film. at is in seconds. */
  destination?: { id: string; at: number; label: string; props?: Partial<Omit<FrameProps, "images" | "span">> }
  /** Decode external artwork before calling draw or paint for the first time. */
  prepare?: () => Promise<void>
  samples: [number, string][]
  cues: Cue[]
  draw: (ctx: CanvasRenderingContext2D, progress: number, props: FrameProps) => void
}

export type Names = { field: string; media: string; moment: string }
export type Piece<N extends Names = Names> = Motion & { readonly names?: N }
type Written<F extends string, M extends string, S extends string, K extends string, D extends FrameProps> =
  Omit<Motion, "fields" | "media" | "samples" | "timing" | "defaults"> & {
    fields?: readonly F[]
    media?: M[]
    samples: [number, S][]
    timing?: { fps: number; marks: Record<K, Time>; windows?: { [Name in NoInfer<M>]?: [from: Time, until: Time] } }
    defaults: D
  }
export function piece<
  F extends Field = Field,
  M extends string = never,
  S extends string = never,
  K extends string = never,
  D extends FrameProps = FrameProps,
>(motion: Written<F, M, S, K, D>) {
  return motion as Motion as Piece<{ field: F | (D extends { target: string } ? "target" : never); media: M; moment: S | K }>
}

export const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))
export const range = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (t: number) => t * t * (3 - 2 * t)
export const ease = (t: number) => 1 - (1 - t) ** 4
export const TAU = 2 * Math.PI

export function paint(ctx: CanvasRenderingContext2D, motion: Motion, progress: number, props: Partial<FrameProps> = {}) {
  ctx.save()
  try {
    ctx.setTransform(ctx.canvas.width / 1600, 0, 0, ctx.canvas.height / 900, 0, 0)
    ctx.clearRect(0, 0, 1600, 900)
    motion.draw(ctx, clamp(progress), { ...motion.defaults, ...props })
  } finally {
    ctx.restore()
  }
}

export function cover(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  x = 0,
  y = 0,
  width = 1600,
  height = 900,
  anchorX = 0.5,
  anchorY = 0.5,
) {
  const w = "naturalWidth" in image ? image.naturalWidth : "videoWidth" in image ? image.videoWidth :
    "displayWidth" in image ? image.displayWidth : Number(image.width)
  const h = "naturalHeight" in image ? image.naturalHeight : "videoHeight" in image ? image.videoHeight :
    "displayHeight" in image ? image.displayHeight : Number(image.height)
  if (!(w > 0 && h > 0 && width > 0 && height > 0)) return
  const scale = Math.max(width / w, height / h)
  const sw = width / scale, sh = height / scale
  ctx.drawImage(image, (w - sw) * clamp(anchorX), (h - sh) * clamp(anchorY), sw, sh, x, y, width, height)
}

/** A motion can receive another shot as a live canvas. Cache source pixels
 * only for still images. Canvas and video frames can change identity-free. */
export function isStaticImage(source:CanvasImageSource) {
  return (typeof HTMLImageElement!=="undefined"&&source instanceof HTMLImageElement)
    || (typeof ImageBitmap!=="undefined"&&source instanceof ImageBitmap)
    || (typeof VideoFrame!=="undefined"&&source instanceof VideoFrame)
}
