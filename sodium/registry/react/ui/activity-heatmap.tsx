"use client"
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select"
import { Tabs, TabsList, TabsTab } from "./tabs"
import { Toggle, ToggleGroup } from "./toggle"
import {
  buildDateSelectItems,
  revealHeatmapDate,
  buildHeatmapGrid,
  DEFAULT_HEATMAP_PERIODS,
  defaultSelectedCell,
  formatDateRange,
  formatIsoDateLong,
  formatIsoDateShort,
  formatSignedPercent,
  formatUnitCount,
  intensityLabel,
  matchesIntensityFilter,
  type ActivityDetailItem,
  type ActivityDetailTone,
  type ActivityFilter,
  type ActivityHeatmapDay,
  type ActivityHeatmapPeriod,
  type ActivityHeatmapProps,
  type ActivityIntensity,
} from "@/lib/sodium-activity-heatmap"
import "./activity-heatmap.css"

export type {
  ActivityDetailItem,
  ActivityDetailTone,
  ActivityFilter,
  ActivityHeatmapDay,
  ActivityHeatmapPeriod,
  ActivityHeatmapProps,
  ActivityIntensity,
}

const LEVELS: ActivityIntensity[] = [0, 1, 2, 3, 4]

export function ActivityHeatmap(props: ActivityHeatmapProps) {
  const [internalPeriod, setInternalPeriod] = useState<string | null>(null)
  const [internalDate, setInternalDate] = useState<string | null>(null)
  const [filter, setFilter] = useState<ActivityFilter>("all")
  const gridRef = useRef<HTMLDivElement | null>(null)

  const title = props.title ?? "Activity"
  const unit = props.unit ?? "events"
  const periods = props.periods?.length ? props.periods : DEFAULT_HEATMAP_PERIODS

  const activePeriodValue = useMemo(() => {
    if (props.period !== undefined && periods.some((p) => p.value === props.period)) return props.period
    if (internalPeriod !== null && periods.some((p) => p.value === internalPeriod)) return internalPeriod
    if (props.defaultPeriod !== undefined && periods.some((p) => p.value === props.defaultPeriod))
      return props.defaultPeriod
    return periods[0]?.value ?? ""
  }, [periods, props.period, internalPeriod, props.defaultPeriod])

  const activePeriod = useMemo(
    () => periods.find((p) => p.value === activePeriodValue) ?? periods[0] ?? DEFAULT_HEATMAP_PERIODS[0],
    [periods, activePeriodValue],
  )

  const grid = useMemo(
    () => buildHeatmapGrid(props.data, activePeriod, props.weekStartsOn ?? 0, unit, props.unitSingular),
    [props.data, activePeriod, props.weekStartsOn, unit, props.unitSingular],
  )

  const activeCell = useMemo(() => {
    if (props.selectedDate) {
      const match = grid.cells.find((cell) => cell.date === props.selectedDate)
      if (match) return match
    }
    if (internalDate) {
      const match = grid.cells.find((cell) => cell.date === internalDate)
      if (match) return match
    }
    if (props.defaultSelectedDate) {
      const match = grid.cells.find((cell) => cell.date === props.defaultSelectedDate)
      if (match) return match
    }
    return defaultSelectedCell(grid)
  }, [grid, props.selectedDate, internalDate, props.defaultSelectedDate])

  useEffect(() => {
    const raf = requestAnimationFrame(() => revealHeatmapDate(gridRef.current, activeCell?.date))
    return () => cancelAnimationFrame(raf)
  }, [activeCell?.date, activePeriodValue])

  const activeDateIndex = useMemo(() => {
    if (!activeCell) return -1
    return grid.cells.findIndex((cell) => cell.date === activeCell.date)
  }, [grid.cells, activeCell])

  const dateItems = useMemo(
    () => buildDateSelectItems(grid, activeCell?.date ?? null, unit, props.unitSingular),
    [grid, activeCell, unit, props.unitSingular],
  )

  const flatMatrix = useMemo(() => grid.weeks.flat(), [grid.weeks])
  const summary = grid.summary

  const selectDate = (iso: string, moveFocus = false) => {
    const cell = grid.cells.find((item) => item.date === iso)
    if (!cell) return
    if (props.selectedDate === undefined) setInternalDate(cell.date)
    props.onSelectedDateChange?.(cell.date, cell.record)
    if (moveFocus) {
      queueMicrotask(() => {
        const target = gridRef.current?.querySelector<HTMLButtonElement>(`button[data-date="${cell.date}"]`)
        target?.focus()
      })
    }
  }

  const stepDate = (offset: number, moveFocus = false) => {
    if (!grid.cells.length) return
    const nextIdx = Math.max(
      0,
      Math.min(grid.cells.length - 1, (activeDateIndex < 0 ? grid.cells.length - 1 : activeDateIndex) + offset),
    )
    selectDate(grid.cells[nextIdx].date, moveFocus)
  }

  const handlePeriodChange = (value: string | null) => {
    if (!value) return
    if (props.period === undefined) setInternalPeriod(value)
    props.onPeriodChange?.(value)
  }

  const handleFilterChange = (values: string[]) => {
    const next = values[0]
    if (next === "all" || next === "active" || next === "peak") setFilter(next)
  }

  const handleCellKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const key = event.key
    if (key === "ArrowDown") {
      event.preventDefault()
      stepDate(1, true)
    } else if (key === "ArrowUp") {
      event.preventDefault()
      stepDate(-1, true)
    } else if (key === "ArrowRight") {
      event.preventDefault()
      stepDate(7, true)
    } else if (key === "ArrowLeft") {
      event.preventDefault()
      stepDate(-7, true)
    } else if (key === "Home") {
      event.preventDefault()
      const first = grid.cells[0]
      if (first) selectDate(first.date, true)
    } else if (key === "End") {
      event.preventDefault()
      const last = grid.cells.at(-1)
      if (last) selectDate(last.date, true)
    } else if (key === "PageUp") {
      event.preventDefault()
      stepDate(-28, true)
    } else if (key === "PageDown") {
      event.preventDefault()
      stepDate(28, true)
    }
  }

  return (
    <section data-slot="activity-heatmap" data-sodium-block="activity-heatmap" aria-label={title}>
      <header data-ah-header="">
        <div data-ah-heading="">
          <h2>{title}</h2>
          <span data-ah-range="">{formatDateRange(grid.startDate, grid.endDate)}</span>
        </div>
        <div data-ah-controls="">
          {props.showIntensityFilter !== false ? (
            <ToggleGroup
              aria-label="Intensity filter"
              size="sm"
              variant="outline"
              deselectable={false}
              value={[filter]}
              onValueChange={handleFilterChange}
            >
              <Toggle value="all">All</Toggle>
              <Toggle value="active">Active</Toggle>
              <Toggle value="peak">Peak</Toggle>
            </ToggleGroup>
          ) : null}
          {periods.length > 1 ? (
            <Tabs value={activePeriodValue} onValueChange={handlePeriodChange}>
              <TabsList aria-label="Activity period" variant="segmented">
                {periods.map((item) => (
                  <TabsTab key={item.value} value={item.value}>
                    {item.label}
                  </TabsTab>
                ))}
              </TabsList>
            </Tabs>
          ) : null}
        </div>
      </header>

      <div data-ah-stats="">
        <div data-ah-stat="">
          <span data-ah-stat-label="">Total {unit}</span>
          <div data-ah-stat-value="">
            <AnimatedNumber value={summary.total} label={`Total ${unit}`} />
            {summary.deltaPercent !== null ? (
              <span
                data-ah-delta=""
                data-trend={summary.deltaPercent > 0 ? "positive" : summary.deltaPercent < 0 ? "negative" : "neutral"}
              >
                {formatSignedPercent(summary.deltaPercent)}
              </span>
            ) : null}
          </div>
        </div>

        <div data-ah-stat="">
          <span data-ah-stat-label="">Active days</span>
          <div data-ah-stat-value="">
            <AnimatedNumber value={summary.activeDays} label="Active days" />
            <span data-ah-stat-meta="">{`${summary.activeRate}%`}</span>
          </div>
        </div>

        <div data-ah-stat="">
          <span data-ah-stat-label="">Current streak</span>
          <div data-ah-stat-value="">
            <AnimatedNumber value={summary.currentStreak} suffix="d" label="Current streak" />
            <span data-ah-stat-meta="">{`best ${summary.longestStreak}d`}</span>
          </div>
        </div>

        <div data-ah-stat="">
          <span data-ah-stat-label="">Peak day</span>
          <div data-ah-stat-value="">
            <AnimatedNumber value={summary.peakDay?.count ?? 0} label="Peak day count" />
            {summary.peakDay ? <span data-ah-stat-meta="">{formatIsoDateShort(summary.peakDay.date)}</span> : null}
          </div>
        </div>
      </div>

      <div data-ah-canvas="">
        <div data-ah-scroll="">
          <div data-ah-matrix="" style={{ "--ah-weeks": String(grid.weeks.length) } as CSSProperties}>
            <div data-ah-months="" aria-hidden="true">
              {grid.months.map((month) => (
                <span
                  key={`${month.label}-${month.weekIndex}`}
                  data-ah-month=""
                  style={{ gridColumn: String(month.weekIndex + 1) }}
                >
                  {month.label}
                </span>
              ))}
            </div>

            <div data-ah-weekdays="" aria-hidden="true">
              {grid.weekdays.map((dayName, idx) => (
                <span key={dayName} data-ah-weekday="">
                  {idx === 1 || idx === 3 || idx === 5 ? dayName : ""}
                </span>
              ))}
            </div>

            <div ref={gridRef} data-ah-grid="" role="grid" aria-label={`${title} calendar`}>
              {flatMatrix.map((cell) =>
                cell.inRange ? (
                  <button
                    key={cell.date}
                    type="button"
                    data-ah-cell=""
                    data-date={cell.date}
                    data-level={String(cell.level)}
                    data-selected={activeCell?.date === cell.date ? "" : undefined}
                    data-dimmed={matchesIntensityFilter(cell, filter) ? undefined : ""}
                    tabIndex={activeCell?.date === cell.date ? 0 : -1}
                    aria-pressed={activeCell?.date === cell.date}
                    aria-label={cell.ariaLabel}
                    onClick={() => selectDate(cell.date)}
                    onKeyDown={handleCellKeyDown}
                  />
                ) : (
                  <span key={`pad-${cell.date}`} data-ah-spacer="" aria-hidden="true" />
                ),
              )}
            </div>
          </div>
        </div>

        <div data-ah-legend="">
          <span data-ah-rhythm="">
            {summary.busiestWeekday
              ? `Most active on ${summary.busiestWeekday} · avg ${summary.averageActiveDay} / active day`
              : `Avg ${summary.averagePerDay} / day`}
          </span>
          <span data-ah-overflow-hint="" aria-hidden="true">
            Scroll dates ↔
          </span>
          <span data-ah-scale="" aria-hidden="true">
            <span>Less</span>
            {LEVELS.map((lvl) => (
              <span key={lvl} data-ah-swatch="" data-level={String(lvl)} />
            ))}
            <span>More</span>
          </span>
        </div>
      </div>

      {activeCell ? (
        <div data-ah-inspector="">
          <div data-ah-inspector-head="">
            <div data-ah-day-meta="" aria-live="polite">
              <strong>{formatIsoDateLong(activeCell.date)}</strong>
              <span data-ah-day-count="">{formatUnitCount(activeCell.count, unit, props.unitSingular)}</span>
              <span data-ah-day-level="">{intensityLabel(activeCell.level)}</span>
            </div>

            <div data-ah-inspector-nav="">
              <div data-ah-date-select="">
                <Select
                  items={dateItems}
                  value={activeCell.date}
                  onValueChange={(value) => {
                    if (typeof value === "string") selectDate(value)
                  }}
                >
                  <SelectTrigger aria-label="Inspect date" />
                  <SelectContent>
                    {dateItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div data-ah-step-buttons="">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Previous day"
                  disabled={activeDateIndex <= 0}
                  onClick={() => stepDate(-1)}
                >
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m10 4-4 4 4 4" />
                  </svg>
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Next day"
                  disabled={activeDateIndex < 0 || activeDateIndex >= grid.cells.length - 1}
                  onClick={() => stepDate(1)}
                >
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m6 4 4 4-4 4" />
                  </svg>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Jump to peak day"
                  disabled={!summary.peakDay || activeCell.date === summary.peakDay.date}
                  onClick={() => {
                    if (summary.peakDay) selectDate(summary.peakDay.date)
                  }}
                >
                  Peak
                </Button>
              </div>
            </div>
          </div>

          {activeCell.record?.summary ? <p data-ah-summary="">{activeCell.record.summary}</p> : null}

          {activeCell.record?.details?.length ? (
            <ul data-ah-details="">
              {activeCell.record.details.map((detail) => (
                <li key={detail.id} data-ah-detail-row="">
                  <span data-ah-detail-main="">
                    {detail.tone && detail.tone !== "neutral" ? (
                      <span data-ah-tone-dot="" data-tone={detail.tone} aria-hidden="true" />
                    ) : null}
                    <span>{detail.label}</span>
                  </span>
                  <span data-ah-detail-meta="">
                    {detail.category ? <span>{detail.category}</span> : null}
                    {detail.value ? <span>{detail.value}</span> : null}
                    {detail.time ? <span>{detail.time}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : !activeCell.record?.summary ? (
            <p data-ah-empty="">
              {activeCell.count > 0
                ? `${formatUnitCount(activeCell.count, unit, props.unitSingular)} recorded on this date.`
                : `No ${unit} recorded on this date.`}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
