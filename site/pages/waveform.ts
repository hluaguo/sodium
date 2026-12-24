import type { Samples } from "@/lib/sodium-sound"

const STEP = 0.012

export function waveform({ rate, left }: Samples, height: number) {
  const size = Math.round(rate * STEP)
  const levels = Array.from({ length: Math.ceil(left.length / size) }, (_, i) =>
    left.subarray(i * size, (i + 1) * size).reduce((high, sample) => Math.max(high, Math.abs(sample)), 0),
  )
  const peak = Math.max(...levels)
  const bars = levels.slice(0, levels.findLastIndex((level) => level > peak * 0.01) + 1)
  const pitch = height / 10
  const width = bars.length * pitch - pitch * 0.375
  const shapes = bars.map((level, i) => {
    const tall = Math.max(pitch * 0.75, Math.sqrt(level / peak) * height)
    return `<rect x="${(i * pitch).toFixed(1)}" y="${((height - tall) / 2).toFixed(1)}" width="${pitch * 0.625}" height="${tall.toFixed(1)}" rx="${pitch * 0.3}"/>`
  })
  return `<svg width="${width.toFixed(1)}" height="${height}" viewBox="0 0 ${width.toFixed(1)} ${height}" aria-hidden="true">${shapes.join("")}</svg>`
}

export const lengthMs = ({ rate, left }: Samples) => Math.round((left.length / rate) * 1000)
