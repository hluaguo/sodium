export type ContextSegment = { label: string; tokens: number }

const tokens = (value: number) => (Number.isFinite(value) ? Math.max(0, value) : 0)

export const formatContextTokens = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value)

/** Align the categories across two snapshots, including removed and new categories. */
export function contextUsage(
  segments: readonly ContextSegment[],
  capacity: number,
  previousSegments?: readonly ContextSegment[],
) {
  const limit = Math.max(1, tokens(capacity))
  const current = new Map<string, number>()
  const previous = new Map<string, number>()
  for (const segment of segments) current.set(segment.label, (current.get(segment.label) ?? 0) + tokens(segment.tokens))
  for (const segment of previousSegments ?? [])
    previous.set(segment.label, (previous.get(segment.label) ?? 0) + tokens(segment.tokens))
  const labels = [...new Set([...current.keys(), ...previous.keys()])]
  const rows = labels.map((label) => {
    const value = current.get(label) ?? 0
    const before = previous.get(label) ?? 0
    return { label, value, before, delta: value - before }
  })
  const total = rows.reduce((sum, row) => sum + row.value, 0)
  const beforeTotal = rows.reduce((sum, row) => sum + row.before, 0)
  return {
    rows,
    total,
    beforeTotal,
    capacity: limit,
    remaining: Math.max(0, limit - total),
    delta: total - beforeTotal,
  }
}

export type ContextUsage = ReturnType<typeof contextUsage>
