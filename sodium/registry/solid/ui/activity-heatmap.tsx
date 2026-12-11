import { createMemo, createSignal, createEffect, For, Show } from "solid-js"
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
  const [internalPeriod, setInternalPeriod] = createSignal<string | null>(null)
  const [internalDate, setInternalDate] = createSignal<string | null>(null)
  const [filter, setFilter] = createSignal<ActivityFilter>("all")
  let gridRef: HTMLDivElement | undefined

  const title = createMemo(() => props.title ?? "Activity")
  const unit = createMemo(() => props.unit ?? "events")
  const periods = createMemo(() => (props.periods?.length ? props.periods : DEFAULT_HEATMAP_PERIODS))

  const activePeriodValue = createMemo(() => {
    const list = periods()
    if (props.period !== undefined && list.some((p) => p.value === props.period)) return props.period
    const picked = internalPeriod()
    if (picked !== null && list.some((p) => p.value === picked)) return picked
    if (props.defaultPeriod !== undefined && list.some((p) => p.value === props.defaultPeriod))
      return props.defaultPeriod
    return list[0]?.value ?? ""
  })

  const activePeriod = createMemo(
    () => periods().find((p) => p.value === activePeriodValue()) ?? periods()[0] ?? DEFAULT_HEATMAP_PERIODS[0],
  )

  const grid = createMemo(() =>
    buildHeatmapGrid(props.data, activePeriod(), props.weekStartsOn ?? 0, unit(), props.unitSingular),
  )

  const activeCell = createMemo(() => {
    const currentGrid = grid()
    const controlled = props.selectedDate
    if (controlled) {
      const match = currentGrid.cells.find((cell) => cell.date === controlled)
      if (match) return match
    }
    const picked = internalDate()
    if (picked) {
      const match = currentGrid.cells.find((cell) => cell.date === picked)
      if (match) return match
    }
    if (props.defaultSelectedDate) {
      const match = currentGrid.cells.find((cell) => cell.date === props.defaultSelectedDate)
      if (match) return match
    }
    return defaultSelectedCell(currentGrid)
  })

  createEffect(
    () => [activeCell()?.date, activePeriodValue()] as const,
    ([date]) => {
      requestAnimationFrame(() => revealHeatmapDate(gridRef, date))
    },
  )

  const activeDateIndex = createMemo(() => {
    const current = activeCell()
    if (!current) return -1
    return grid().cells.findIndex((cell) => cell.date === current.date)
  })

  const dateItems = createMemo(() =>
    buildDateSelectItems(grid(), activeCell()?.date ?? null, unit(), props.unitSingular),
  )

  const selectDate = (iso: string, moveFocus = false) => {
    const cell = grid().cells.find((item) => item.date === iso)
    if (!cell) return
    if (props.selectedDate === undefined) setInternalDate(cell.date)
    props.onSelectedDateChange?.(cell.date, cell.record)
    if (moveFocus) {
      queueMicrotask(() => {
        const target = gridRef?.querySelector<HTMLButtonElement>(`button[data-date="${cell.date}"]`)
        target?.focus()
      })
    }
  }

  const stepDate = (offset: number, moveFocus = false) => {
    const list = grid().cells
    if (!list.length) return
    const idx = activeDateIndex()
    const nextIdx = Math.max(0, Math.min(list.length - 1, (idx < 0 ? list.length - 1 : idx) + offset))
    selectDate(list[nextIdx].date, moveFocus)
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

  const handleCellKeyDown = (event: KeyboardEvent) => {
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
      const first = grid().cells[0]
      if (first) selectDate(first.date, true)
    } else if (key === "End") {
      event.preventDefault()
      const last = grid().cells.at(-1)
      if (last) selectDate(last.date, true)
    } else if (key === "PageUp") {
      event.preventDefault()
      stepDate(-28, true)
    } else if (key === "PageDown") {
      event.preventDefault()
      stepDate(28, true)
    }
  }

  const summary = createMemo(() => grid().summary)
  const flatMatrix = createMemo(() => grid().weeks.flat())

  return (
    <section data-slot="activity-heatmap" data-sodium-block="activity-heatmap" aria-label={title()}>
      <header data-ah-header="">
        <div data-ah-heading="">
          <h2>{title()}</h2>
          <span data-ah-range="">{formatDateRange(grid().startDate, grid().endDate)}</span>
        </div>
        <div data-ah-controls="">
          <Show when={props.showIntensityFilter !== false}>
            <ToggleGroup
              aria-label="Intensity filter"
              size="sm"
              variant="outline"
              deselectable={false}
              value={[filter()]}
              onValueChange={handleFilterChange}
            >
              <Toggle value="all">All</Toggle>
              <Toggle value="active">Active</Toggle>
              <Toggle value="peak">Peak</Toggle>
            </ToggleGroup>
          </Show>
          <Show when={periods().length > 1}>
            <Tabs value={activePeriodValue()} onValueChange={handlePeriodChange}>
              <TabsList aria-label="Activity period" variant="segmented">
                <For each={periods()}>{(item) => <TabsTab value={item.value}>{item.label}</TabsTab>}</For>
              </TabsList>
            </Tabs>
          </Show>
        </div>
      </header>

      <div data-ah-stats="">
        <div data-ah-stat="">
          <span data-ah-stat-label="">Total {unit()}</span>
          <div data-ah-stat-value="">
            <AnimatedNumber value={summary().total} label={`Total ${unit()}`} />
            <Show when={summary().deltaPercent !== null}>
              <span
                data-ah-delta=""
                data-trend={
                  (summary().deltaPercent ?? 0) > 0
                    ? "positive"
                    : (summary().deltaPercent ?? 0) < 0
                      ? "negative"
                      : "neutral"
                }
              >
                {formatSignedPercent(summary().deltaPercent ?? 0)}
              </span>
            </Show>
          </div>
        </div>

        <div data-ah-stat="">
          <span data-ah-stat-label="">Active days</span>
          <div data-ah-stat-value="">
            <AnimatedNumber value={summary().activeDays} label="Active days" />
            <span data-ah-stat-meta="">{`${summary().activeRate}%`}</span>
          </div>
        </div>

        <div data-ah-stat="">
          <span data-ah-stat-label="">Current streak</span>
          <div data-ah-stat-value="">
            <AnimatedNumber value={summary().currentStreak} suffix="d" label="Current streak" />
            <span data-ah-stat-meta="">{`best ${summary().longestStreak}d`}</span>
          </div>
        </div>

        <div data-ah-stat="">
          <span data-ah-stat-label="">Peak day</span>
          <div data-ah-stat-value="">
            <AnimatedNumber value={summary().peakDay?.count ?? 0} label="Peak day count" />
            <Show when={summary().peakDay}>
              {(peak) => <span data-ah-stat-meta="">{formatIsoDateShort(peak().date)}</span>}
            </Show>
          </div>
        </div>
      </div>

      <div data-ah-canvas="">
        <div data-ah-scroll="">
          <div data-ah-matrix="" style={{ "--ah-weeks": String(grid().weeks.length) }}>
            <div data-ah-months="" aria-hidden="true">
              <For each={grid().months}>
                {(month) => (
                  <span data-ah-month="" style={{ "grid-column": String(month.weekIndex + 1) }}>
                    {month.label}
                  </span>
                )}
              </For>
            </div>

            <div data-ah-weekdays="" aria-hidden="true">
              <For each={grid().weekdays}>
                {(dayName, idx) => (
                  <span data-ah-weekday="">{idx() === 1 || idx() === 3 || idx() === 5 ? dayName : ""}</span>
                )}
              </For>
            </div>

            <div ref={gridRef} data-ah-grid="" role="grid" aria-label={`${title()} calendar`}>
              <For each={flatMatrix()}>
                {(cell) => (
                  <Show when={cell.inRange} fallback={<span data-ah-spacer="" aria-hidden="true" />}>
                    <button
                      type="button"
                      data-ah-cell=""
                      data-date={cell.date}
                      data-level={String(cell.level)}
                      data-selected={activeCell()?.date === cell.date ? "" : undefined}
                      data-dimmed={matchesIntensityFilter(cell, filter()) ? undefined : ""}
                      tabindex={activeCell()?.date === cell.date ? 0 : -1}
                      aria-pressed={activeCell()?.date === cell.date ? "true" : "false"}
                      aria-label={cell.ariaLabel}
                      onClick={() => selectDate(cell.date)}
                      onKeyDown={handleCellKeyDown}
                    />
                  </Show>
                )}
              </For>
            </div>
          </div>
        </div>

        <div data-ah-legend="">
          <span data-ah-rhythm="">
            {summary().busiestWeekday
              ? `Most active on ${summary().busiestWeekday} · avg ${summary().averageActiveDay} / active day`
              : `Avg ${summary().averagePerDay} / day`}
          </span>
          <span data-ah-overflow-hint="" aria-hidden="true">
            Scroll dates ↔
          </span>
          <span data-ah-scale="" aria-hidden="true">
            <span>Less</span>
            <For each={LEVELS}>{(lvl) => <span data-ah-swatch="" data-level={String(lvl)} />}</For>
            <span>More</span>
          </span>
        </div>
      </div>

      <Show when={activeCell()}>
        {(selected) => (
          <div data-ah-inspector="">
            <div data-ah-inspector-head="">
              <div data-ah-day-meta="" aria-live="polite">
                <strong>{formatIsoDateLong(selected().date)}</strong>
                <span data-ah-day-count="">{formatUnitCount(selected().count, unit(), props.unitSingular)}</span>
                <span data-ah-day-level="">{intensityLabel(selected().level)}</span>
              </div>

              <div data-ah-inspector-nav="">
                <div data-ah-date-select="">
                  <Select
                    items={dateItems()}
                    value={selected().date}
                    onValueChange={(value) => {
                      if (typeof value === "string") selectDate(value)
                    }}
                  >
                    <SelectTrigger aria-label="Inspect date" />
                    <SelectContent>
                      <For each={dateItems()}>{(item) => <SelectItem value={item.value}>{item.label}</SelectItem>}</For>
                    </SelectContent>
                  </Select>
                </div>

                <div data-ah-step-buttons="">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Previous day"
                    disabled={activeDateIndex() <= 0}
                    onClick={() => stepDate(-1)}
                  >
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m10 4-4 4 4 4" />
                    </svg>
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Next day"
                    disabled={activeDateIndex() < 0 || activeDateIndex() >= grid().cells.length - 1}
                    onClick={() => stepDate(1)}
                  >
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m6 4 4 4-4 4" />
                    </svg>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Jump to peak day"
                    disabled={!summary().peakDay || selected().date === summary().peakDay?.date}
                    onClick={() => {
                      const peak = summary().peakDay
                      if (peak) selectDate(peak.date)
                    }}
                  >
                    Peak
                  </Button>
                </div>
              </div>
            </div>

            <Show when={selected().record?.summary}>{(copy) => <p data-ah-summary="">{copy()}</p>}</Show>

            <Show
              when={selected().record?.details?.length}
              fallback={
                <Show when={!selected().record?.summary}>
                  <p data-ah-empty="">
                    {selected().count > 0
                      ? `${formatUnitCount(selected().count, unit(), props.unitSingular)} recorded on this date.`
                      : `No ${unit()} recorded on this date.`}
                  </p>
                </Show>
              }
            >
              <ul data-ah-details="">
                <For each={selected().record?.details ?? []}>
                  {(detail) => (
                    <li data-ah-detail-row="">
                      <span data-ah-detail-main="">
                        <Show when={detail.tone && detail.tone !== "neutral"}>
                          <span data-ah-tone-dot="" data-tone={detail.tone} aria-hidden="true" />
                        </Show>
                        <span>{detail.label}</span>
                      </span>
                      <span data-ah-detail-meta="">
                        <Show when={detail.category}>{(cat) => <span>{cat()}</span>}</Show>
                        <Show when={detail.value}>{(val) => <span>{val()}</span>}</Show>
                        <Show when={detail.time}>{(time) => <span>{time()}</span>}</Show>
                      </span>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
          </div>
        )}
      </Show>
    </section>
  )
}
