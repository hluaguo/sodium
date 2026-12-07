"use client"
import { useMemo, useRef, useState } from "react"
import { Button } from "./button"
import { Input } from "./input"
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select"
import { Tabs, TabsList, TabsPanel, TabsTab } from "./tabs"
import { Toggle } from "./toggle"
import { flip } from "@/lib/sodium-flip"
import {
  TRIP_ACTIVITY_CATEGORIES,
  appendDayActivity,
  cloneTripDays,
  createTripActivity,
  formatDuration,
  formatStopNumber,
  moveActivityToDay,
  removeDayActivity,
  reorderDayActivities,
  resolveActiveActivity,
  resolveActiveDay,
  routeNodePositions,
  routeProgressRatio,
  routeSvgPath,
  toggleActivityStatus,
  tripCategoryLabel,
  tripDayDurationMinutes,
  tripStatusLabel,
  tripTotalActivities,
  type RoutePoint,
  type TripActivity,
  type TripActivityCategory,
  type TripActivityStatus,
  type TripDay,
  type TripItineraryProps,
} from "@/lib/sodium-trip-itinerary"
import "./trip-itinerary.css"

export type {
  RoutePoint,
  TripActivity,
  TripActivityCategory,
  TripActivityStatus,
  TripDay,
  TripItineraryProps,
}

const categorySelectItems = TRIP_ACTIVITY_CATEGORIES.map((entry) => ({
  value: entry.value,
  label: entry.label,
}))

function RouteGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <path d="M8.5 18H13a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h4.5" />
    </svg>
  )
}

function ArrowUpIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" />
    </svg>
  )
}

function ArrowDownIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 3.5v9M4.5 9 8 12.5 11.5 9" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m3.5 8.5 3 3 6-6.5" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M8 3.5v9M3.5 8h9" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 4.5h10M6 4.5V3h4v1.5M5 4.5l.5 8.5h5l.5-8.5" />
    </svg>
  )
}

function TrailIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12.5h4a2.25 2.25 0 0 0 0-4.5H5.5a2.25 2.25 0 0 1 0-4.5H13" />
      <path d="m10.5 1.5 2.5 2-2.5 2" />
    </svg>
  )
}

function TransitConnectorIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 2.5v11M5.5 10.5 8 13l2.5-2.5" />
    </svg>
  )
}

/**
 * Multi-day travel schedule with sliding day tabs, animated schematic route
 * continuity, compositor FLIP activity reordering, cross-day moves, and inline
 * stop creation.
 */
export function TripItinerary(props: TripItineraryProps) {
  const [internalDays, setInternalDays] = useState<TripDay[] | undefined>(() =>
    props.defaultDays ? cloneTripDays(props.defaultDays) : undefined,
  )
  const [internalDayId, setInternalDayId] = useState<string | undefined>(props.defaultDayId)
  const [internalActivityId, setInternalActivityId] = useState<string | null | undefined>(
    props.defaultSelectedActivityId,
  )
  const [draftTitle, setDraftTitle] = useState("")
  const [draftCategory, setDraftCategory] = useState<TripActivityCategory>("sight")

  const stopsListRef = useRef<HTMLDivElement | null>(null)

  const days = props.days !== undefined ? props.days : (internalDays ?? [])
  const requestedDayId = props.dayId !== undefined ? props.dayId : internalDayId
  const activeDay = resolveActiveDay(days, requestedDayId)
  const activeDayId = activeDay?.id ?? ""

  const requestedActivityId =
    props.selectedActivityId !== undefined ? props.selectedActivityId : internalActivityId
  const activeActivity = resolveActiveActivity(activeDay, requestedActivityId)
  const activeActivityIndex = (() => {
    if (!activeDay || !activeActivity) return 0
    const idx = activeDay.activities.findIndex((item) => item.id === activeActivity.id)
    return idx >= 0 ? idx : 0
  })()

  const routePoints = useMemo(
    () => routeNodePositions(activeDay?.activities.length ?? 0),
    [activeDay?.activities.length],
  )
  const routePath = useMemo(() => routeSvgPath(routePoints), [routePoints])
  const activeRoutePoint = routePoints[activeActivityIndex] ?? { x: 50, y: 50 }
  const routeProgress = routeProgressRatio(activeActivityIndex, activeDay?.activities.length ?? 0)

  const daySelectItems = useMemo(
    () => days.map((day) => ({ value: day.id, label: `${day.label} · ${day.date}` })),
    [days],
  )

  const headerLocation = [props.location, props.dateRange].filter(Boolean).join(" · ")
  const allowAdd = props.allowAdd ?? true
  const allowReorder = props.allowReorder ?? true

  const commitDays = (next: TripDay[]) => {
    if (props.days === undefined) setInternalDays(next)
    props.onDaysChange?.(next)
  }

  const selectDay = (nextId: string | null) => {
    if (!nextId) return
    const target = days.find((day) => day.id === nextId)
    if (!target) return
    if (props.dayId === undefined) setInternalDayId(nextId)
    props.onDayChange?.(nextId)
    const firstId = target.activities[0]?.id ?? null
    if (props.selectedActivityId === undefined) setInternalActivityId(firstId)
    props.onSelectActivity?.(firstId)
  }

  const selectActivity = (id: string | null) => {
    if (props.selectedActivityId === undefined) setInternalActivityId(id)
    props.onSelectActivity?.(id)
  }

  const collectStopRows = () => {
    const container = stopsListRef.current
    if (!container) return []
    return Array.from(container.children)
      .filter((node): node is HTMLElement => node instanceof HTMLElement && node.hasAttribute("data-stop-id"))
      .map((el) => ({ el, key: el.getAttribute("data-stop-id") ?? "" }))
  }

  const reorder = (dayId: string, activityId: string, fromIndex: number, toIndex: number) => {
    const day = days.find((entry) => entry.id === dayId)
    if (!day || toIndex < 0 || toIndex >= day.activities.length || fromIndex === toIndex) return
    const next = reorderDayActivities(days, dayId, fromIndex, toIndex)
    flip(collectStopRows(), () => {
      commitDays(next)
      return true
    })
    selectActivity(activityId)
    props.onReorderActivity?.(dayId, activityId, fromIndex, toIndex)
  }

  const moveToDay = (fromDayId: string, toDayId: string | null, activityId: string) => {
    if (!toDayId || fromDayId === toDayId) return
    const next = moveActivityToDay(days, fromDayId, toDayId, activityId)
    commitDays(next)
    if (props.dayId === undefined) setInternalDayId(toDayId)
    props.onDayChange?.(toDayId)
    selectActivity(activityId)
  }

  const toggleConfirmed = (dayId: string, activityId: string) => {
    const next = toggleActivityStatus(days, dayId, activityId)
    commitDays(next)
  }

  const removeActivity = (dayId: string, activityId: string) => {
    const currentDay = days.find((entry) => entry.id === dayId)
    if (!currentDay) return
    const idx = currentDay.activities.findIndex((item) => item.id === activityId)
    const next = removeDayActivity(days, dayId, activityId)
    flip(collectStopRows(), () => {
      commitDays(next)
      return true
    })
    const remaining = next.find((entry) => entry.id === dayId)?.activities ?? []
    const fallback = remaining[Math.min(idx, remaining.length - 1)]?.id ?? null
    selectActivity(fallback)
    props.onRemoveActivity?.(dayId, activityId)
  }

  const addActivity = () => {
    const title = draftTitle.trim()
    if (!activeDay || !title) return
    const activity = createTripActivity(activeDay, {
      title,
      category: draftCategory,
    })
    const next = appendDayActivity(days, activeDay.id, activity)
    commitDays(next)
    setDraftTitle("")
    selectActivity(activity.id)
    props.onAddActivity?.(activeDay.id, activity)
  }

  return (
    <section
      data-sodium-block=""
      data-slot="trip-itinerary"
      aria-label={props.label ?? props.title}
    >
      <header data-ti-header="">
        <div data-ti-heading="">
          <span data-ti-symbol="" aria-hidden="true">
            <RouteGlyph />
          </span>
          <div data-ti-title-group="">
            <h3 data-slot="trip-itinerary-title">{props.title}</h3>
            {headerLocation && <span data-ti-location="">{headerLocation}</span>}
          </div>
        </div>
        <dl data-ti-stats="">
          <div>
            <dt>Days</dt>
            <dd>{days.length}</dd>
          </div>
          <div>
            <dt>Stops</dt>
            <dd>{tripTotalActivities(days)}</dd>
          </div>
          <div>
            <dt>Day time</dt>
            <dd>{formatDuration(tripDayDurationMinutes(activeDay))}</dd>
          </div>
        </dl>
      </header>

      <Tabs value={activeDayId} onValueChange={selectDay}>
        <div data-ti-day-bar="">
          <TabsList variant="underline" aria-label="Trip days" data-ti-days="">
            {days.map((day) => (
              <TabsTab key={day.id} value={day.id}>
                <strong>{day.label}</strong>
                <span data-ti-day-date="">{day.date}</span>
                <span data-ti-day-count="">{day.activities.length}</span>
              </TabsTab>
            ))}
          </TabsList>
        </div>

        <div data-ti-route="">
          <div data-ti-route-head="">
            <span data-ti-route-theme="">
              <TrailIcon />
              <span>{activeDay?.theme ?? activeDay?.label ?? "Route"}</span>
            </span>
            <span data-ti-route-counter="" aria-live="polite">
              {activeDay?.activities.length
                ? `Stop ${formatStopNumber(activeActivityIndex)} / ${formatStopNumber(activeDay.activities.length - 1)} · ${activeActivity?.area ?? ""}`
                : "No stops scheduled"}
            </span>
          </div>

          {(activeDay?.activities.length ?? 0) > 0 && (
            <div data-ti-route-canvas="" aria-hidden="true">
              <svg
                data-ti-route-svg=""
                viewBox="0 0 1000 120"
                preserveAspectRatio="none"
                fill="none"
              >
                <path
                  d={routePath}
                  stroke="currentColor"
                  strokeOpacity="0.22"
                  strokeWidth="1.5"
                  strokeDasharray="4 5"
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  d={routePath}
                  stroke="currentColor"
                  strokeOpacity="0.6"
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>

              <div data-ti-route-nodes="">
                {routePoints.map((point, index) => (
                  <span
                    key={index}
                    data-ti-route-node=""
                    data-visited={index <= activeActivityIndex ? "" : undefined}
                    data-active={index === activeActivityIndex ? "" : undefined}
                    style={{ left: `${point.x}%`, top: `${point.y}%` }}
                  >
                    <span data-ti-route-dot="" />
                  </span>
                ))}
              </div>

              <div data-ti-route-beacon-layer="">
                <div
                  data-ti-route-beacon-track=""
                  style={{
                    transform: `translate3d(${activeRoutePoint.x}%, ${activeRoutePoint.y}%, 0)`,
                  }}
                >
                  <span data-ti-route-beacon="" />
                </div>
              </div>
            </div>
          )}

          <div
            data-ti-progress-track=""
            role="progressbar"
            aria-label="Day route progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(routeProgress * 100)}
          >
            <span style={{ transform: `scaleX(${routeProgress})` }} />
          </div>
        </div>

        {days.map((day) => (
          <TabsPanel key={day.id} value={day.id}>
            <div data-ti-layout="">
              <div data-ti-timeline="">
                <div
                  data-ti-stops=""
                  ref={(el) => {
                    if (day.id === activeDayId) stopsListRef.current = el
                  }}
                >
                  {day.activities.length ? (
                    day.activities.map((activity, index) => {
                      const isSelected = activeActivity?.id === activity.id
                      const isFirst = index === 0
                      const isLast = index >= day.activities.length - 1
                      return (
                        <div key={activity.id} data-ti-stop-wrap="" data-stop-id={activity.id}>
                          {index > 0 && activity.transit && (
                            <div data-ti-transit="">
                              <TransitConnectorIcon />
                              <span>{activity.transit}</span>
                            </div>
                          )}
                          <div
                            data-ti-row=""
                            data-active={isSelected ? "" : undefined}
                            data-status={activity.status ?? "flexible"}
                          >
                            <Button
                              variant="ghost"
                              data-ti-select-btn=""
                              aria-pressed={isSelected ? "true" : "false"}
                              aria-label={`Select ${activity.title}`}
                              onClick={() => selectActivity(activity.id)}
                            >
                              <span data-ti-stop-index="" aria-hidden="true">
                                {formatStopNumber(index)}
                              </span>
                              <span data-ti-stop-copy="">
                                <span data-ti-stop-name="">{activity.title}</span>
                                <span data-ti-stop-sub="">
                                  <span
                                    data-ti-status-dot=""
                                    data-status={activity.status ?? "flexible"}
                                    aria-hidden="true"
                                  />
                                  <span>{tripCategoryLabel(activity.category)}</span>
                                  <span>·</span>
                                  <span>{activity.area}</span>
                                </span>
                              </span>
                              <span data-ti-stop-time="">
                                <strong>{activity.time}</strong>
                                <span>{formatDuration(activity.durationMinutes)}</span>
                              </span>
                            </Button>

                            {allowReorder && (
                              <div data-ti-reorder="">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  aria-label={`Move ${activity.title} earlier`}
                                  disabled={isFirst}
                                  onClick={() => reorder(day.id, activity.id, index, index - 1)}
                                >
                                  <ArrowUpIcon />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  aria-label={`Move ${activity.title} later`}
                                  disabled={isLast}
                                  onClick={() => reorder(day.id, activity.id, index, index + 1)}
                                >
                                  <ArrowDownIcon />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })
                  ) : (
                    <p data-slot="trip-itinerary-empty">
                      No activities planned for {day.label}. Add a stop below to start the route.
                    </p>
                  )}
                </div>

                {allowAdd && (
                  <form
                    data-ti-add=""
                    onSubmit={(event) => {
                      event.preventDefault()
                      addActivity()
                    }}
                  >
                    <Input
                      size="sm"
                      placeholder={`Add stop to ${day.label}`}
                      aria-label="New activity"
                      value={draftTitle}
                      onValueChange={setDraftTitle}
                    />
                    <div data-ti-add-cat="">
                      <Select
                        items={categorySelectItems}
                        value={draftCategory}
                        onValueChange={(value) => {
                          if (value) setDraftCategory(value as TripActivityCategory)
                        }}
                      >
                        <SelectTrigger aria-label="Activity category" />
                        <SelectContent>
                          {categorySelectItems.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!draftTitle.trim()}
                      type="submit"
                      onClick={(event) => {
                        event.preventDefault()
                        addActivity()
                      }}
                    >
                      <PlusIcon />
                      Add stop
                    </Button>
                  </form>
                )}
              </div>

              <aside data-ti-detail="" aria-label="Activity details">
                {activeActivity ? (
                  <div data-ti-detail-body="">
                    <span data-ti-detail-eyebrow="">
                      {`${day.label} · Stop ${formatStopNumber(activeActivityIndex)} of ${formatStopNumber(Math.max(0, day.activities.length - 1))}`}
                    </span>
                    <h4 data-slot="trip-itinerary-stop-title">{activeActivity.title}</h4>
                    {activeActivity.note && (
                      <p data-slot="trip-itinerary-stop-note">{activeActivity.note}</p>
                    )}
                    <dl data-ti-meta="">
                      <dt>Time</dt>
                      <dd data-ti-meta-mono="">
                        {`${activeActivity.time} · ${formatDuration(activeActivity.durationMinutes)}`}
                      </dd>
                      <dt>Area</dt>
                      <dd>{activeActivity.area}</dd>
                      <dt>Category</dt>
                      <dd>{tripCategoryLabel(activeActivity.category)}</dd>
                      <dt>Status</dt>
                      <dd>
                        <span
                          data-ti-status-dot=""
                          data-status={activeActivity.status ?? "flexible"}
                          aria-hidden="true"
                        />
                        {tripStatusLabel(activeActivity.status)}
                      </dd>
                      {activeActivity.transit && (
                        <>
                          <dt>Transit</dt>
                          <dd data-ti-meta-mono="">{activeActivity.transit}</dd>
                        </>
                      )}
                    </dl>

                    <div data-ti-detail-actions="">
                      <Toggle
                        variant="outline"
                        size="sm"
                        aria-label={`Confirm ${activeActivity.title}`}
                        pressed={activeActivity.status === "confirmed"}
                        onPressedChange={() => toggleConfirmed(day.id, activeActivity.id)}
                      >
                        <CheckIcon />
                        {activeActivity.status === "confirmed" ? "Confirmed" : "Confirm"}
                      </Toggle>

                      {allowReorder && days.length > 1 && (
                        <div data-ti-move-day="">
                          <Select
                            items={daySelectItems}
                            value={day.id}
                            onValueChange={(targetDay) => moveToDay(day.id, targetDay, activeActivity.id)}
                          >
                            <SelectTrigger aria-label="Move activity to day" />
                            <SelectContent>
                              {daySelectItems.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      {allowReorder && (
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Remove ${activeActivity.title}`}
                          onClick={() => removeActivity(day.id, activeActivity.id)}
                        >
                          <TrashIcon />
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <p data-slot="trip-itinerary-empty">
                    Select a stop from the schedule to inspect route timing and notes.
                  </p>
                )}
              </aside>
            </div>
          </TabsPanel>
        ))}
      </Tabs>
    </section>
  )
}
