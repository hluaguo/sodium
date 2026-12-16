import { flipKeyed } from "@/lib/sodium-flip"
import { pageRows } from "@/lib/sodium-table-view"
import type { SeriesValue } from "@/lib/sodium-plot-series"

export type BreakdownItem = {
  id: string
  label: string
  value: number
  previous?: number
  history?: readonly SeriesValue[]
}
export type BreakdownSort = "total" | "change"
export type RankedBreakdownProps = {
  title: string
  items: readonly BreakdownItem[]
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (id: string | null) => void
  sort?: BreakdownSort
  defaultSort?: BreakdownSort
  onSortChange?: (sort: BreakdownSort) => void
  pageSize?: number
  formatValue?: (value: number) => string
  emptyLabel?: string
}

const count = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 })
const share = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 })
const amount = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0)

export function rankBreakdown(
  items: readonly BreakdownItem[],
  order: BreakdownSort,
  formatValue = (n: number) => count.format(n),
) {
  const compared = items.some((item) => Number.isFinite(item.previous))
  const sort = compared ? order : "total"
  const peak = items.reduce((max, item) => Math.max(max, amount(item.value)), 0)
  const weight = (item: BreakdownItem) => (peak ? amount(item.value) / peak : 0)
  const total = items.reduce((sum, item) => sum + weight(item), 0)
  const rows = items.map((item) => {
    const value = amount(item.value)
    const delta = Number.isFinite(item.previous) ? value - amount(item.previous!) : undefined
    const change = delta === undefined ? "—" : (delta > 0 ? "+" : delta < 0 ? "−" : "") + formatValue(Math.abs(delta))
    const portion = share.format(total ? weight(item) / total : 0)
    const formatted = formatValue(value)
    return {
      id: item.id,
      item,
      delta,
      change,
      portion,
      formatted,
      weight: weight(item),
      summary: formatted + ", " + portion + " of total" + (delta === undefined ? "" : ", change " + change),
    }
  })
  rows.sort((a, b) => {
    if (sort === "change") {
      if (a.delta === undefined || b.delta === undefined)
        return Number(a.delta === undefined) - Number(b.delta === undefined)
      if (a.delta !== b.delta) return b.delta - a.delta
    }
    return b.weight - a.weight
  })
  return {
    rows,
    sort,
    compared,
    byId: new Map(rows.map((row) => [row.id, row])),
    hasTrends: items.some((item) => item.history?.length),
  }
}

export function breakdownPage(data: ReturnType<typeof rankBreakdown>, query: string, page: number, size = 6) {
  const filter = query.trim().toLowerCase()
  const matches = filter ? data.rows.filter((row) => row.item.label.toLowerCase().includes(filter)) : data.rows
  const current = pageRows(matches, page, Number.isFinite(size) ? Math.max(1, Math.floor(size)) : 6)
  return {
    ...current,
    count: matches.length,
    ids: current.rows.map((row) => row.id),
    searchable: data.rows.length > current.pageSize,
  }
}

export function observeBreakdownRows(list: HTMLOListElement) {
  const selector = "[data-sd-breakdown-id]"
  const motion = list.ownerDocument.defaultView!.matchMedia("(prefers-reduced-motion: reduce)")
  const offsets = () => new Map(Array.from(list.querySelectorAll<HTMLElement>(selector), (row) => [row, row.offsetTop]))
  let previous = offsets()
  const resize = new ResizeObserver(() => {
    previous = offsets()
  })
  const reorder = new MutationObserver(() => {
    const before = previous
    previous = offsets()
    if (motion.matches) return
    const moved: HTMLElement[] = []
    for (const [row, top] of previous) {
      const start = before.get(row)
      if (start === undefined || start === top) continue
      row.style.transform = `translateY(${start - top}px)`
      moved.push(row)
    }
    if (!moved.length) return
    flipKeyed(
      list,
      selector,
      "data-sd-breakdown-id",
      () => {
        for (const row of moved) row.style.removeProperty("transform")
        return true
      },
      { attributes: ["style"] },
    )
  })
  resize.observe(list)
  reorder.observe(list, { childList: true })
  return () => {
    resize.disconnect()
    reorder.disconnect()
  }
}
