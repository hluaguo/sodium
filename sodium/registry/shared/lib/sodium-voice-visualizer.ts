/**
 * Framework-independent helpers for Sodium's VoiceVisualizer: bar geometry,
 * level fitting, a live audio follower and a speech-like generator for previews.
 */

export type VoiceState = "disconnected" | "connecting" | "listening" | "thinking" | "speaking"

export const VOICE_STATE_LABELS: Record<VoiceState, string> = {
  disconnected: "disconnected",
  connecting: "connecting",
  listening: "listening",
  thinking: "thinking",
  speaking: "speaking",
}

const clamp = (value: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0)

/** How far each bar sits from the nearer edge: 0 for the outer pair, rising toward the centre. */
export function barDistances(count: number): number[] {
  return Array.from({ length: count }, (_, index) => Math.min(index, count - 1 - index))
}

/** Resample any number of levels (0–1) into `count` bars. */
export function fitLevels(levels: readonly number[] | undefined, count: number): number[] {
  if (!levels?.length) return Array.from({ length: count }, () => 0)
  if (levels.length === count) return levels.map(clamp)
  return Array.from({ length: count }, (_, index) => {
    const position = count === 1 ? 0 : (index / (count - 1)) * (levels.length - 1)
    const low = Math.floor(position)
    const high = Math.min(levels.length - 1, low + 1)
    return clamp(levels[low] + (levels[high] - levels[low]) * (position - low))
  })
}

/** Order frequency bands so the strongest (lowest) sits in the centre and quieter ones fan outward. */
function centreOut(bands: number[]): number[] {
  const out = Array.from({ length: bands.length }, () => 0)
  const centre = Math.floor((bands.length - 1) / 2)
  bands.forEach((value, rank) => {
    const offset = Math.ceil(rank / 2) * (rank % 2 === 0 ? 1 : -1)
    out[Math.min(bands.length - 1, Math.max(0, centre + offset))] = value
  })
  return out
}

/**
 * A speech-like envelope for previews and demos: syllables come and go,
 * louder in the centre. `time` is milliseconds since speaking began.
 */
export function syntheticLevels(time: number, count: number): number[] {
  const syllable = 0.55 + 0.45 * Math.sin(time / 90) * Math.sin(time / 230 + 1.3)
  const phrase = time % 2600 > 2300 ? 0.15 : 1
  const bands = Array.from({ length: count }, (_, rank) => {
    const jitter = 0.5 + 0.5 * Math.sin(time / (70 + rank * 23) + rank * 1.7)
    return clamp((0.35 + 0.65 * syllable * jitter) * phrase * (1 - rank / (count * 1.6)))
  })
  return centreOut(bands)
}

export type FollowAudioOptions = {
  /** Reuse an existing AudioContext. Otherwise one is created and closed on stop. */
  context?: AudioContext
  /** Minimum milliseconds between updates. Defaults to 60. */
  interval?: number
}

/**
 * Follow a MediaStream or AudioNode and report one level per bar,
 * loudest band in the centre. Returns a function that stops listening.
 */
export function followAudioLevels(
  source: MediaStream | AudioNode,
  count: number,
  onLevels: (levels: number[]) => void,
  options: FollowAudioOptions = {},
): () => void {
  const context = options.context ?? (source instanceof AudioNode ? source.context : new AudioContext())
  const ownsContext = !options.context && !(source instanceof AudioNode)
  const input = source instanceof AudioNode ? source : (context as AudioContext).createMediaStreamSource(source)
  const analyser = context.createAnalyser()
  analyser.fftSize = 256
  analyser.smoothingTimeConstant = 0.7
  input.connect(analyser)
  const bins = new Uint8Array(analyser.frequencyBinCount)
  // Voice energy lives in the lower third of the spectrum.
  const usable = Math.max(count, Math.floor(bins.length / 3))
  const interval = options.interval ?? 60
  let frame = 0
  let last = 0
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    if (now - last < interval) return
    last = now
    analyser.getByteFrequencyData(bins)
    const size = usable / count
    const bands = Array.from({ length: count }, (_, band) => {
      let sum = 0
      const start = Math.floor(band * size)
      const end = Math.max(start + 1, Math.floor((band + 1) * size))
      for (let bin = start; bin < end; bin++) sum += bins[bin]
      return clamp(Math.sqrt(sum / (end - start) / 255))
    })
    onLevels(centreOut(bands))
  }
  frame = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(frame)
    input.disconnect(analyser)
    if (ownsContext) void (context as AudioContext).close()
  }
}
