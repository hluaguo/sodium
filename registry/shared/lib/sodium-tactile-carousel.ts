/** Format a zero-padded slide counter like `"02 / 05"` for a 0-based index. */
export function formatSlideCounter(index: number, total: number): string {
  if (total <= 0) return "00 / 00"
  const width = Math.max(2, String(total).length)
  const current = String(Math.min(Math.max(Math.trunc(index), 0), total - 1) + 1).padStart(width, "0")
  return `${current} / ${String(total).padStart(width, "0")}`
}
