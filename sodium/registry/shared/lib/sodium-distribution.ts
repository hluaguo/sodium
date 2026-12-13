export type DistributionBin = {
  start: number
  end: number
  count: number
  inclusiveEnd: boolean
}

export type Distribution = ReturnType<typeof distribution>

function between(a: number, b: number, t: number) {
  if (t === 0 || a === b) return a
  if (t === 1) return b
  return Number.isFinite(b - a) ? a + (b - a) * t : a * (1 - t) + b * t
}

export function distribution(samples: readonly number[]) {
  const values = samples.filter(Number.isFinite).sort((a, b) => a - b)
  const count = values.length
  const min = values.at(0)
  const max = values.at(-1)

  function percentile(percent: number) {
    if (!count || !Number.isFinite(percent) || percent < 0 || percent > 100) return undefined
    const position = (percent / 100) * (count - 1)
    const lower = Math.floor(position)
    return between(values[lower], values[Math.ceil(position)], position - lower)
  }

  function bins(requested = 24): DistributionBin[] {
    if (min === undefined || max === undefined) return []
    const size = Number.isFinite(requested) ? Math.max(1, Math.min(256, Math.round(requested))) : 24
    const result: DistributionBin[] = []
    let cursor = 0
    let start = min
    for (let i = 1; i <= size; i++) {
      const end = between(min, max, i / size)
      const inclusiveEnd = end === max
      if (start === end && !inclusiveEnd) continue
      const first = cursor
      while (cursor < count && (inclusiveEnd || values[cursor] < end)) cursor++
      result.push({ start, end, count: cursor - first, inclusiveEnd })
      if (inclusiveEnd) break
      start = end
    }
    return result
  }

  return { count, min, max, percentile, bins }
}

export function asDistribution(samples: readonly number[] | Distribution): Distribution {
  return "percentile" in samples ? samples : distribution(samples)
}
