export type SeriesValue = number | null | undefined
export type SeriesDomain = readonly [number, number]
export type PlotOptions = {
  domain?: SeriesDomain
  origin?: number
  resolution?: number
}

function finite(value: SeriesValue): value is number {
  return typeof value === "number" && Number.isFinite(value)
}

export function seriesExtent(...groups: readonly (readonly SeriesValue[])[]): SeriesDomain | undefined {
  let min = Infinity
  let max = -Infinity
  for (const values of groups) {
    for (const value of values) {
      if (!finite(value)) continue
      if (value < min) min = value
      if (value > max) max = value
    }
  }
  if (min <= max) return [min, max]
}

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const coordinate = (ratio: number) => Math.round(ratio * 1000000) / 10000

function scaleFor(values: readonly SeriesValue[], domain?: SeriesDomain, includeZero = false) {
  const length = values.length
  const extent = seriesExtent(values)
  const fallback: SeriesDomain =
    includeZero && extent ? [Math.min(0, extent[0]), Math.max(0, extent[1])] : (extent ?? [0, 1])
  const [min, max] = domain && finite(domain[0]) && finite(domain[1]) && domain[0] <= domain[1] ? domain : fallback
  const scale = finite(max - min) ? 1 : 0.5
  const bottom = min * scale
  const span = max * scale - bottom
  const x = (index: number) => (length < 2 ? 50 : coordinate(index / (length - 1)))
  const y = (value: number) => (span ? coordinate(1 - clamp((value * scale - bottom) / span)) : 50)
  const point = (index: number) => {
    const value = values[index]
    if (finite(value)) return { index, value, x: x(index), y: y(value) }
  }
  return { x, y, min, max, extent, point }
}

export function plotBars(values: readonly SeriesValue[], options: Pick<PlotOptions, "domain" | "resolution"> = {}) {
  const { y, extent } = scaleFor(values, options.domain, true)
  const base = y(0)
  const count = finite(options.resolution)
    ? Math.min(values.length, Math.max(1, Math.floor(options.resolution)))
    : values.length
  let cursor = 0
  let last = -1
  const bars = Array.from({ length: count }, (_, index) => {
    const end = Math.floor(((index + 1) * values.length) / count)
    let peak: number | undefined
    for (; cursor < end; cursor++) {
      const value = values[cursor]
      if (finite(value) && (peak === undefined || Math.abs(value) > Math.abs(peak))) peak = value
    }
    if (peak !== undefined) last = index
    const top = peak === undefined ? base : y(peak)
    return { top: Math.min(base, top), height: Math.abs(top - base), value: peak }
  })
  return { bars, extent, last }
}

export function plotSeries(values: readonly SeriesValue[], options: PlotOptions = {}) {
  const length = values.length
  const { x, y, min, max, extent, point } = scaleFor(values, options.domain)
  const base = finite(options.origin) ? y(options.origin) : 100
  const resolution = finite(options.resolution) ? Math.max(1, Math.floor(options.resolution)) : 1024
  const stride = Math.max(1, Math.ceil(length / resolution))
  let line = ""
  let area = ""
  let dots = ""
  let first: number | undefined
  let last: number | undefined
  let cursor = 0
  while (cursor < length) {
    if (!finite(values[cursor])) {
      cursor++
      continue
    }
    const start = cursor
    first ??= start
    let segment = ""
    let previous = -1
    const append = (index: number) => {
      if (index === previous) return
      const p = point(index)!
      segment += (previous < 0 ? "M" : "L") + p.x + " " + p.y
      previous = index
    }
    append(start)
    while (cursor < length && finite(values[cursor])) {
      const stop = Math.min(length, cursor + stride)
      let low = cursor
      let high = cursor
      for (; cursor < stop && finite(values[cursor]); cursor++) {
        if (values[cursor]! < values[low]!) low = cursor
        if (values[cursor]! > values[high]!) high = cursor
      }
      append(Math.min(low, high))
      append(Math.max(low, high))
    }
    last = cursor - 1
    if (last === start) dots += segment + "h0"
    else {
      append(last)
      line += segment
      area += segment + "L" + x(last) + " " + base + "H" + x(start) + "Z"
    }
  }
  return {
    line,
    area,
    dots,
    extent,
    min,
    max,
    x,
    y,
    point,
    first: first === undefined ? undefined : point(first),
    last: last === undefined ? undefined : point(last),
    indexAt: (fraction: number) => (length && finite(fraction) ? Math.round(clamp(fraction) * (length - 1)) : -1),
  }
}
