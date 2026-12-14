import { distribution } from "./sodium-distribution"

export type ColumnValue = string | number | null | undefined
export type ColumnFilter =
  | { kind: "empty" }
  | { kind: "value"; value: string }
  | { kind: "range"; start: number; end: number; inclusiveEnd: boolean }

export function cellText(value: ColumnValue) {
  return value == null || (typeof value === "number" && !Number.isFinite(value)) ? "" : String(value).trim()
}

export function cellNumber(value: ColumnValue) {
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined
  const text = cellText(value)
  if (!/^[+-]?(?:(?:0|[1-9]\d*)(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) return
  const number = Number(text)
  if (!Number.isFinite(number) || (Number.isInteger(number) && !Number.isSafeInteger(number))) return
  return number
}

export function isNumericColumn(values: readonly ColumnValue[]) {
  let found = false
  for (const value of values) {
    if (!cellText(value)) continue
    if (cellNumber(value) === undefined) return false
    found = true
  }
  return found
}

export function summarizeColumn(
  values: readonly ColumnValue[],
  options: { categorical?: boolean; limit?: number } = {},
) {
  const numeric = !options.categorical && isNumericColumn(values)
  const counts = new Map<string, number>()
  const numbers: number[] = []
  let missing = 0
  for (const value of values) {
    const text = cellText(value)
    if (!text) {
      missing++
      continue
    }
    if (numeric) {
      numbers.push(cellNumber(value)!)
    } else {
      counts.set(text, (counts.get(text) ?? 0) + 1)
    }
  }
  const populated = values.length - missing
  const distinct = numeric ? new Set(numbers).size : counts.size
  const limit = Math.max(1, Math.trunc(options.limit ?? 5))
  const frequent = Array.from(counts, ([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
  return { populated, missing, distinct, frequent, numbers: numeric ? distribution(numbers) : undefined }
}

export function matchesColumn(value: ColumnValue, filter?: ColumnFilter | null) {
  if (!filter) return true
  if (filter.kind === "empty") return cellText(value) === ""
  if (filter.kind === "value") return cellText(value) === filter.value
  const number = cellNumber(value)
  return (
    number !== undefined && number >= filter.start && (filter.inclusiveEnd ? number <= filter.end : number < filter.end)
  )
}
