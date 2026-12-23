/** Keep exact frame durations (e.g. 224/25) from rounding up a second time. */
export function frameCount(duration: number, fps: number) {
  const n = duration * fps
  return Math.max(1, Math.ceil(n - Number.EPSILON * n * 2))
}

/** Preserve subframe motion while rounding away the error introduced by
 * converting a cut from frames to seconds to progress and back. */
export function framePosition(progress: number, frames: number) {
  return Math.round(progress * frames * 1e6) / 1e6
}

/** Convert a nonuniform series of frame holds into a random-access edit list.
 * Sampling is left-closed. A seek exactly on a cut shows the incoming picture. */
export function cadence(holds: readonly number[]) {
  if (!holds.length || holds.some((n) => !Number.isSafeInteger(n) || n <= 0))
    throw new Error("Give every picture a positive whole frame count.")
  let length = 0
  const cuts = holds.map((frames, index) => {
    const first = length
    length += frames
    return { index, first, frames, end: length }
  })
  const at = (frame: number) => {
    const f = Math.min(length, Math.max(0, frame))
    const shot = cuts.find((shot) => f + 1e-8 < shot.end) ?? cuts[cuts.length - 1]
    return { ...shot, local: Math.max(0, f - shot.first), progress: Math.max(0, (f - shot.first) / shot.frames) }
  }
  return { cuts, length, at }
}
