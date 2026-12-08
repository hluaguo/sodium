export type ActivityIntensity = 0 | 1 | 2 | 3 | 4
export type ActivityFilter = "all" | "active" | "peak"
export type ActivityDetailTone = "neutral" | "success" | "warning" | "danger"

export type ActivityDetailItem = {
  id: string
  label: string
  value?: string
  category?: string
  time?: string
  tone?: ActivityDetailTone
}

export type ActivityHeatmapDay = {
  /** ISO date string in YYYY-MM-DD format. */
  date: string
  /** Numeric activity count for that date. */
  count: number
  /** Optional explicit intensity level (0–4). Computed automatically when omitted. */
  level?: ActivityIntensity
  /** Optional concise summary for the selected day. */
  summary?: string
  /** Optional structured items recorded on this date. */
  details?: ActivityDetailItem[]
}

export type ActivityHeatmapPeriod = {
  value: string
  label: string
  /** Rolling day count ending at endDate or the latest date in data. */
  days?: number
  startDate?: string
  endDate?: string
}

export type ActivityHeatmapProps = {
  /** Heading and accessible region name. Defaults to "Activity". */
  title?: string
  /** Plural unit label for counts, e.g. "deployments". Defaults to "events". */
  unit?: string
  /** Singular unit label, e.g. "deployment". Derived from unit when omitted. */
  unitSingular?: string
  /** Sparse or dense daily records; missing dates in the active window fill with 0. */
  data: ActivityHeatmapDay[]
  /** Selectable period windows. Defaults to 90d, 180d, and 1Y. */
  periods?: ActivityHeatmapPeriod[]
  /** Controlled period value. */
  period?: string
  /** Initial period value when uncontrolled. */
  defaultPeriod?: string
  /** Fires when the period changes. */
  onPeriodChange?: (period: string) => void
  /** Controlled selected ISO date (YYYY-MM-DD). */
  selectedDate?: string
  /** Initial selected ISO date when uncontrolled. */
  defaultSelectedDate?: string
  /** Fires when the selected date changes. */
  onSelectedDateChange?: (date: string, day: ActivityHeatmapDay | null) => void
  /** Week start day: 0 for Sunday (default), 1 for Monday. */
  weekStartsOn?: 0 | 1
  /** Show the intensity filter toggle group. Defaults to true. */
  showIntensityFilter?: boolean
}

export type HeatmapCell = {
  date: string
  count: number
  level: ActivityIntensity
  inRange: boolean
  dayOfWeek: number
  weekIndex: number
  record: ActivityHeatmapDay | null
  ariaLabel: string
}

export type HeatmapMonthLabel = {
  label: string
  weekIndex: number
}

export type HeatmapSummary = {
  total: number
  activeDays: number
  totalDays: number
  activeRate: number
  averagePerDay: number
  averageActiveDay: number
  currentStreak: number
  longestStreak: number
  peakDay: HeatmapCell | null
  busiestWeekday: string | null
  previousTotal: number | null
  deltaPercent: number | null
}

export type HeatmapGrid = {
  weeks: HeatmapCell[][]
  cells: HeatmapCell[]
  months: HeatmapMonthLabel[]
  weekdays: string[]
  startDate: string
  endDate: string
  summary: HeatmapSummary
}

export const DEFAULT_HEATMAP_PERIODS: ActivityHeatmapPeriod[] = [
  { value: "90d", label: "90d", days: 90 },
  { value: "180d", label: "180d", days: 180 },
  { value: "365d", label: "1Y", days: 365 },
]

const DAY_MS = 86_400_000
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const SHORT_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const LONG_WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

const longDateFmt = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

const shortDateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})

const monthYearFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

export function parseIsoDate(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number)
  if (!y || !m || !d) return Date.UTC(2026, 0, 1)
  return Date.UTC(y, m - 1, d)
}

export function toIsoDate(ms: number): string {
  const date = new Date(ms)
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, "0")
  const d = String(date.getUTCDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export function addIsoDays(iso: string, delta: number): string {
  return toIsoDate(parseIsoDate(iso) + delta * DAY_MS)
}

export function formatIsoDateLong(iso: string): string {
  return longDateFmt.format(new Date(parseIsoDate(iso)))
}

export function formatIsoDateShort(iso: string): string {
  return shortDateFmt.format(new Date(parseIsoDate(iso)))
}

export function formatDateRange(startIso: string, endIso: string): string {
  const start = new Date(parseIsoDate(startIso))
  const end = new Date(parseIsoDate(endIso))
  if (start.getUTCFullYear() === end.getUTCFullYear()) {
    return `${shortDateFmt.format(start)} – ${shortDateFmt.format(end)}, ${end.getUTCFullYear()}`
  }
  return `${monthYearFmt.format(start)} – ${monthYearFmt.format(end)}`
}

export function formatUnitCount(count: number, unit = "events", unitSingular?: string): string {
  const singular = unitSingular ?? (unit.endsWith("s") && unit.length > 1 ? unit.slice(0, -1) : unit)
  return `${count.toLocaleString("en-US")} ${count === 1 ? singular : unit}`
}

export function intensityLabel(level: ActivityIntensity): string {
  if (level === 0) return "Quiet"
  if (level === 1) return "Light"
  if (level === 2) return "Moderate"
  if (level === 3) return "High"
  return "Peak"
}

export function matchesIntensityFilter(cell: HeatmapCell, filter: ActivityFilter): boolean {
  if (filter === "active") return cell.count > 0
  if (filter === "peak") return cell.level >= 3
  return true
}

function computeLevel(count: number, thresholds: [number, number, number]): ActivityIntensity {
  if (count <= 0) return 0
  if (count <= thresholds[0]) return 1
  if (count <= thresholds[1]) return 2
  if (count <= thresholds[2]) return 3
  return 4
}

function deriveThresholds(counts: number[]): [number, number, number] {
  const positives = counts.filter((value) => value > 0).sort((a, b) => a - b)
  if (!positives.length) return [1, 2, 3]
  const pick = (ratio: number) => positives[Math.min(positives.length - 1, Math.floor((positives.length - 1) * ratio))]
  const q1 = pick(0.25)
  const q2 = Math.max(q1, pick(0.55))
  const q3 = Math.max(q2, pick(0.82))
  return [q1, q2, q3]
}

export function buildHeatmapGrid(
  data: ActivityHeatmapDay[],
  period: ActivityHeatmapPeriod,
  weekStartsOn: 0 | 1 = 0,
  unit = "events",
  unitSingular?: string,
): HeatmapGrid {
  const byDate = new Map<string, ActivityHeatmapDay>()
  let latestMs = -Infinity
  for (const entry of data) {
    byDate.set(entry.date, entry)
    const ms = parseIsoDate(entry.date)
    if (ms > latestMs) latestMs = ms
  }

  const endMs = period.endDate
    ? parseIsoDate(period.endDate)
    : Number.isFinite(latestMs)
      ? latestMs
      : Date.UTC(2026, 10, 30)

  const spanDays = Math.max(7, period.days ?? 90)
  const startMs = period.startDate ? parseIsoDate(period.startDate) : endMs - (spanDays - 1) * DAY_MS
  const safeStartMs = Math.min(startMs, endMs)
  const totalDays = Math.round((endMs - safeStartMs) / DAY_MS) + 1

  const inRangeCounts: number[] = []
  for (let ms = safeStartMs; ms <= endMs; ms += DAY_MS) {
    const rec = byDate.get(toIsoDate(ms))
    if (rec && rec.count > 0) inRangeCounts.push(rec.count)
  }
  const thresholds = deriveThresholds(inRangeCounts)

  const startDow = new Date(safeStartMs).getUTCDay()
  const leadingOffset = (startDow - weekStartsOn + 7) % 7
  const gridStartMs = safeStartMs - leadingOffset * DAY_MS

  const endDow = new Date(endMs).getUTCDay()
  const trailingOffset = 6 - ((endDow - weekStartsOn + 7) % 7)
  const gridEndMs = endMs + trailingOffset * DAY_MS

  const weeks: HeatmapCell[][] = []
  const cells: HeatmapCell[] = []
  const weekdayTotals = [0, 0, 0, 0, 0, 0, 0]

  let weekIndex = 0
  for (let ms = gridStartMs; ms <= gridEndMs; ms += 7 * DAY_MS) {
    const column: HeatmapCell[] = []
    for (let row = 0; row < 7; row++) {
      const cellMs = ms + row * DAY_MS
      const iso = toIsoDate(cellMs)
      const inRange = cellMs >= safeStartMs && cellMs <= endMs
      const record = inRange ? (byDate.get(iso) ?? null) : null
      const count = record ? Math.max(0, record.count) : 0
      const level = !inRange ? 0 : (record?.level ?? computeLevel(count, thresholds))
      const dow = new Date(cellMs).getUTCDay()
      if (inRange) weekdayTotals[dow] += count
      const cell: HeatmapCell = {
        date: iso,
        count,
        level,
        inRange,
        dayOfWeek: dow,
        weekIndex,
        record,
        ariaLabel: `${formatIsoDateLong(iso)}: ${formatUnitCount(count, unit, unitSingular)}`,
      }
      column.push(cell)
      if (inRange) cells.push(cell)
    }
    weeks.push(column)
    weekIndex++
  }

  const months: HeatmapMonthLabel[] = []
  let lastMonth = -1
  let lastWeekLabeled = -4
  for (let wi = 0; wi < weeks.length; wi++) {
    const firstInRange = weeks[wi].find((cell) => cell.inRange)
    if (!firstInRange) continue
    const monthIndex = new Date(parseIsoDate(firstInRange.date)).getUTCMonth()
    const hasFirstOfMonth = weeks[wi].some(
      (cell) => cell.inRange && new Date(parseIsoDate(cell.date)).getUTCDate() === 1,
    )
    if ((wi === 0 || (hasFirstOfMonth && monthIndex !== lastMonth)) && wi - lastWeekLabeled >= 3) {
      months.push({ label: SHORT_MONTHS[monthIndex], weekIndex: wi })
      lastMonth = monthIndex
      lastWeekLabeled = wi
    }
  }

  let total = 0
  let activeDays = 0
  let longestStreak = 0
  let runningStreak = 0
  let peakDay: HeatmapCell | null = null

  for (const cell of cells) {
    total += cell.count
    if (cell.count > 0) {
      activeDays++
      runningStreak++
      if (runningStreak > longestStreak) longestStreak = runningStreak
      if (!peakDay || cell.count >= peakDay.count) peakDay = cell
    } else {
      runningStreak = 0
    }
  }

  let currentStreak = 0
  for (let i = cells.length - 1; i >= 0; i--) {
    if (cells[i].count > 0) {
      currentStreak++
    } else if (i === cells.length - 1 && cells.length > 1 && cells[i - 1].count > 0) {
      // Allow current streak to continue through yesterday if today has no activity yet.
      continue
    } else {
      break
    }
  }

  let busiestWeekday: string | null = null
  let maxWeekdayTotal = 0
  for (let dow = 0; dow < 7; dow++) {
    if (weekdayTotals[dow] > maxWeekdayTotal) {
      maxWeekdayTotal = weekdayTotals[dow]
      busiestWeekday = LONG_WEEKDAYS[dow]
    }
  }

  const prevStartMs = safeStartMs - totalDays * DAY_MS
  const prevEndMs = safeStartMs - DAY_MS
  let previousTotal = 0
  let hasPrevData = false
  for (const entry of data) {
    const ms = parseIsoDate(entry.date)
    if (ms >= prevStartMs && ms <= prevEndMs) {
      hasPrevData = true
      previousTotal += Math.max(0, entry.count)
    }
  }
  const deltaPercent =
    hasPrevData && previousTotal > 0 ? Math.round(((total - previousTotal) / previousTotal) * 100) : null

  const weekdays = Array.from({ length: 7 }, (_, i) => SHORT_WEEKDAYS[(weekStartsOn + i) % 7])

  return {
    weeks,
    cells,
    months,
    weekdays,
    startDate: toIsoDate(safeStartMs),
    endDate: toIsoDate(endMs),
    summary: {
      total,
      activeDays,
      totalDays,
      activeRate: totalDays > 0 ? Math.round((activeDays / totalDays) * 100) : 0,
      averagePerDay: totalDays > 0 ? Number((total / totalDays).toFixed(1)) : 0,
      averageActiveDay: activeDays > 0 ? Number((total / activeDays).toFixed(1)) : 0,
      currentStreak,
      longestStreak,
      peakDay,
      busiestWeekday,
      previousTotal: hasPrevData ? previousTotal : null,
      deltaPercent,
    },
  }
}

export function defaultSelectedCell(grid: HeatmapGrid): HeatmapCell | null {
  if (grid.summary.peakDay) return grid.summary.peakDay
  for (let i = grid.cells.length - 1; i >= 0; i--) {
    if (grid.cells[i].count > 0) return grid.cells[i]
  }
  return grid.cells.at(-1) ?? null
}

export function buildDateSelectItems(
  grid: HeatmapGrid,
  selectedDate: string | null,
  unit = "events",
  unitSingular?: string,
  limit = 36,
): { value: string; label: string }[] {
  const picked: HeatmapCell[] = []
  const seen = new Set<string>()
  const push = (cell: HeatmapCell | null | undefined) => {
    if (!cell || seen.has(cell.date)) return
    seen.add(cell.date)
    picked.push(cell)
  }

  if (selectedDate) push(grid.cells.find((cell) => cell.date === selectedDate))
  push(grid.summary.peakDay)

  for (let i = grid.cells.length - 1; i >= 0 && picked.length < limit; i--) {
    if (grid.cells[i].count > 0) push(grid.cells[i])
  }
  if (!picked.length && grid.cells.length) push(grid.cells.at(-1))

  picked.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))

  return picked.map((cell) => ({
    value: cell.date,
    label: `${formatIsoDateShort(cell.date)} · ${formatUnitCount(cell.count, unit, unitSingular)}`,
  }))
}

export function formatSignedPercent(delta: number): string {
  if (delta === 0) return "0%"
  return delta > 0 ? `+${delta}%` : `−${Math.abs(delta)}%`
}
