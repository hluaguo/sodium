"use client"
import { useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react"
import { AnimatedNumber } from "./animated-number"
import { Avatar, AvatarFallback, AvatarImage } from "./avatar"
import { Button } from "./button"
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select"
import { Toggle } from "./toggle"
import {
  availabilityCell,
  availabilityDates,
  availabilityDay,
  availabilityDescribe,
  availabilityGridKey,
  availabilityGroups,
  availabilityHours,
  availabilityIndex,
  availabilityInitials,
  availabilityIsMonday,
  availabilityRange,
  availabilityShift,
  availabilityToday,
  availabilityWeekStart,
  type AvailabilityCell,
  type AvailabilityGridProps,
  type AvailabilityPerson,
  type AvailabilitySelection,
} from "@/lib/sodium-availability-grid"
import "./availability-grid.css"

export type {
  AvailabilityCell,
  AvailabilityEntry,
  AvailabilityGridProps,
  AvailabilityPerson,
  AvailabilitySelection,
  AvailabilityStatus,
} from "@/lib/sodium-availability-grid"

function useControlled<T>(value: T | undefined, initial: () => T, onChange: ((value: T) => void) | undefined) {
  const [inner, setInner] = useState<T>(initial)
  const get = value === undefined ? inner : value
  const set = (next: T) => {
    if (value === undefined) setInner(() => next)
    onChange?.(next)
  }
  return [get, set] as const
}

const EVERYONE = "__everyone"
const ALL_DATES = "__all_dates"

const closeIcon = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
)
const load = (value: number) => ({ "--sd-avail-load": String(value) }) as CSSProperties

/**
 * Team capacity over the next working days. Page through time, narrow to a
 * team or to people with room, focus a day, and open any person's day for
 * what fills it.
 */
export function AvailabilityGrid(props: AvailabilityGridProps) {
  const id = useId()
  const today = props.today ?? availabilityToday()
  const [start, setStart] = useControlled(
    props.start,
    () => props.defaultStart ?? availabilityWeekStart(today),
    props.onStartChange,
  )
  const [day, setDay] = useControlled<string | null>(props.day, () => props.defaultDay ?? null, props.onDayChange)
  const [group, setGroup] = useControlled<string | null>(
    props.group,
    () => props.defaultGroup ?? null,
    props.onGroupChange,
  )
  const [availableOnly, setAvailableOnly] = useControlled(
    props.availableOnly,
    () => props.defaultAvailableOnly ?? false,
    props.onAvailableOnlyChange,
  )
  const [selected, setSelected] = useControlled<AvailabilitySelection | null>(
    props.selected,
    () => props.defaultSelected ?? null,
    props.onSelectedChange,
  )
  const [compactDayView, setCompactDayView] = useState(false)
  const [roving, setRoving] = useState<string | null>(null)
  const table = useRef<HTMLTableElement>(null)

  const h = (hours: number) => availabilityHours(hours, props.locale)
  const dates = useMemo(() => availabilityDates(start, props.days, props.weekends), [start, props.days, props.weekends])
  const index = useMemo(() => availabilityIndex(props.entries), [props.entries])
  const cellOf = (person: AvailabilityPerson, date: string) => availabilityCell(person, date, index, props.capacity)
  const focusDay = day && dates.includes(day) ? day : null
  const viewDate = compactDayView ? focusDay : null
  const shownDates = viewDate ? [viewDate] : dates
  const dayItems = [
    { value: ALL_DATES, label: "All dates" },
    ...dates.map((value) => ({ value, label: availabilityDay(value, props.locale).long })),
  ]
  const groups = availabilityGroups(props.people)
  const groupItems = [{ value: EVERYONE, label: "Everyone" }, ...groups.map((value) => ({ value, label: value }))]
  const people = props.people.filter(
    (person) =>
      (!group || person.group === group) &&
      (!availableOnly || (focusDay ? [focusDay] : dates).some((date) => cellOf(person, date).free > 0)),
  )
  const grid = people.map((person) => dates.map((date) => cellOf(person, date)))
  const totals = dates.map((_, col) => grid.reduce((sum, row) => sum + row[col].free, 0))
  const free = focusDay ? totals[dates.indexOf(focusDay)] : totals.reduce((sum, value) => sum + value, 0)
  const range = availabilityRange(dates[0], dates[dates.length - 1], props.locale)
  const selectedPerson = selected && props.people.find((item) => item.id === selected.person)
  const current =
    selected && selectedPerson && dates.includes(selected.date) ? cellOf(selectedPerson, selected.date) : null
  const dayPeople = focusDay
    ? grid
        .map((row) => row[dates.indexOf(focusDay)])
        .filter((cell) => cell.free > 0)
        .sort((a, b) => b.free - a.free)
    : []
  const currentRow = current ? people.indexOf(current.person) : -1
  const tabStop =
    roving && people[Number(roving.split(":")[0])] && shownDates[Number(roving.split(":")[1])]
      ? roving
      : current && currentRow >= 0 && shownDates.includes(current.date)
        ? `${currentRow}:${shownDates.indexOf(current.date)}`
        : "0:0"

  const focus = (selector: string) =>
    requestAnimationFrame(() => {
      ;(
        table.current?.querySelector<HTMLElement>(selector) ??
        table.current?.querySelector<HTMLElement>('[data-sd-avail-cell][tabindex="0"]')
      )?.focus()
    })
  const cellSelector = (person: string, date: string) =>
    `[data-sd-avail-cell][data-person="${CSS.escape(person)}"][data-date="${date}"]`

  function chooseDayView(value: string | null) {
    const next = value && value !== ALL_DATES ? value : null
    setCompactDayView(next !== null)
    setDay(next)
    setRoving(null)
    if (next && selected?.date !== next) setSelected(null)
  }

  function select(cell: AvailabilityCell) {
    setSelected(
      selected && selected.person === cell.person.id && selected.date === cell.date
        ? null
        : { person: cell.person.id, date: cell.date },
    )
  }

  function onGridKeyDown(event: KeyboardEvent<HTMLTableElement>) {
    const target = availabilityGridKey(event.nativeEvent, table.current)
    if (!target) return
    event.preventDefault()
    target.focus()
  }

  return (
    <section
      data-slot="availability-grid"
      data-day-view={viewDate ? "" : undefined}
      data-sodium-block=""
      aria-labelledby={`${id}-title`}
    >
      <header data-slot="availability-grid-header">
        <div data-slot="availability-grid-heading">
          <h2 id={`${id}-title`} data-slot="availability-grid-title">
            {props.label ?? "Availability"}
          </h2>
          <span data-slot="availability-grid-summary">
            <AnimatedNumber value={Math.round(free)} label="Free hours" /> h free
          </span>
        </div>
        <div data-slot="availability-grid-pager" role="group" aria-label="Dates">
          <Button
            variant="outline"
            size="sm"
            focusableWhenDisabled
            disabled={dates.includes(today)}
            onClick={() => {
              setStart(availabilityWeekStart(today))
              setRoving(null)
              setCompactDayView(false)
            }}
          >
            Today
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous dates"
            onClick={() => {
              setStart(availabilityShift(start, props.days, props.weekends, -1))
              setRoving(null)
              setCompactDayView(false)
            }}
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
              <path d="M10 3.5 5.5 8l4.5 4.5" />
            </svg>
          </Button>
          <span data-sd-avail-range="">{range}</span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next dates"
            onClick={() => {
              setStart(availabilityShift(start, props.days, props.weekends, 1))
              setRoving(null)
              setCompactDayView(false)
            }}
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
              <path d="M6 3.5 10.5 8 6 12.5" />
            </svg>
          </Button>
        </div>
      </header>

      <div data-slot="availability-grid-toolbar">
        {groups.length ? (
          <div data-sd-avail-team="">
            <Select
              items={groupItems}
              value={group ?? EVERYONE}
              onValueChange={(value) => setGroup(!value || value === EVERYONE ? null : value)}
            >
              <SelectTrigger aria-label="Team" />
              <SelectContent>
                {groupItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
        <Toggle
          variant="outline"
          size="sm"
          pressed={availableOnly}
          onPressedChange={(pressed) => setAvailableOnly(pressed)}
        >
          Has capacity
        </Toggle>
        <div data-sd-avail-day-view="">
          <Select
            items={dayItems}
            value={viewDate ?? ALL_DATES}
            onValueChange={(value) => chooseDayView(typeof value === "string" ? value : null)}
          >
            <SelectTrigger aria-label="Day view" />
            <SelectContent>
              {dayItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div data-slot="availability-grid-scroll">
        <table ref={table} data-slot="availability-grid-table" onKeyDown={onGridKeyDown}>
          <caption data-sd-avail-sr="">
            {props.label ?? "Availability"}, {range}
          </caption>
          <thead>
            <tr>
              <th scope="col" data-sd-avail-corner="">
                <span data-sd-avail-sr="">Person</span>
              </th>
              {shownDates.map((date, col) => {
                const label = availabilityDay(date, props.locale)
                return (
                  <th
                    key={date}
                    scope="col"
                    data-date={date}
                    data-today={date === today ? "" : undefined}
                    data-focus={focusDay === date ? "" : undefined}
                    data-week-start={col > 0 && availabilityIsMonday(date) ? "" : undefined}
                    aria-current={date === today ? "date" : undefined}
                  >
                    <Toggle
                      data-sd-avail-day=""
                      size="sm"
                      aria-label={label.long}
                      pressed={focusDay === date}
                      onPressedChange={(pressed) => {
                        setDay(pressed ? date : null)
                        if (!pressed) setCompactDayView(false)
                      }}
                    >
                      <span data-sd-avail-weekday="">{label.weekday}</span>
                      <span data-sd-avail-date="">{label.number}</span>
                    </Toggle>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {people.length ? (
              people.map((person, row) => (
                <tr key={person.id} data-slot="availability-grid-row">
                  <th scope="row" data-sd-avail-person="">
                    <Avatar size="sm">
                      {person.avatar ? <AvatarImage src={person.avatar} alt="" /> : null}
                      <AvatarFallback>{availabilityInitials(person.name)}</AvatarFallback>
                    </Avatar>
                    <span data-sd-avail-name="">
                      <span>{person.name}</span>
                      {person.role ? <span data-sd-avail-role="">{person.role}</span> : null}
                    </span>
                  </th>
                  {shownDates.map((date, col) => {
                    const cell = cellOf(person, date)
                    const key = `${row}:${col}`
                    const isSelected = current?.person.id === person.id && current?.date === date
                    return (
                      <td
                        key={date}
                        data-focus={focusDay === date ? "" : undefined}
                        data-week-start={col > 0 && availabilityIsMonday(date) ? "" : undefined}
                        data-dim={focusDay && focusDay !== date ? "" : undefined}
                      >
                        <Button
                          data-sd-avail-cell=""
                          data-person={person.id}
                          data-date={date}
                          data-status={cell.status}
                          data-row={row}
                          data-col={col}
                          variant="ghost"
                          tabIndex={tabStop === key ? 0 : -1}
                          aria-pressed={isSelected ? "true" : "false"}
                          aria-label={`${person.name}, ${availabilityDay(date, props.locale).long}: ${availabilityDescribe(cell, props.locale)}`}
                          onFocus={() => {
                            setRoving(key)
                          }}
                          onClick={() => select(cell)}
                        >
                          <span data-sd-avail-meter="" aria-hidden="true">
                            <span data-sd-avail-fill="" style={load(cell.load)} />
                          </span>
                          <span data-sd-avail-compact-hours="">
                            {cell.status === "off"
                              ? "Off"
                              : cell.status === "over"
                                ? h(cell.booked - cell.capacity) + " over"
                                : cell.status === "full"
                                  ? "Full"
                                  : h(cell.free) + " free"}
                          </span>
                        </Button>
                      </td>
                    )
                  })}
                </tr>
              ))
            ) : (
              <tr>
                <td data-slot="availability-grid-empty" colSpan={shownDates.length + 1}>
                  No one matches
                </td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Free</th>
              {shownDates.map((date, col) => (
                <td
                  key={date}
                  data-focus={focusDay === date ? "" : undefined}
                  data-week-start={col > 0 && availabilityIsMonday(date) ? "" : undefined}
                >
                  {h(totals[dates.indexOf(date)] ?? 0)}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>

      <div data-slot="availability-grid-details" role="region" aria-label="Details">
        {current ? (
          <div key={`${current.person.id}|${current.date}`} data-sd-avail-detail="" data-status={current.status}>
            <div data-sd-avail-detail-head="">
              <Avatar size="md">
                {current.person.avatar ? <AvatarImage src={current.person.avatar} alt="" /> : null}
                <AvatarFallback>{availabilityInitials(current.person.name)}</AvatarFallback>
              </Avatar>
              <div data-sd-avail-detail-title="">
                <strong>{current.person.name}</strong>
                <span>{availabilityDay(current.date, props.locale).long}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close details"
                onClick={() => {
                  focus(cellSelector(current.person.id, current.date))
                  setSelected(null)
                }}
              >
                {closeIcon}
              </Button>
            </div>
            <div data-sd-avail-load="">
              <span data-sd-avail-status="">{availabilityDescribe(current, props.locale)}</span>
              {current.status !== "off" ? (
                <>
                  <span data-sd-avail-bar="" aria-hidden="true">
                    <span style={load(current.load)} />
                  </span>
                  <span data-sd-avail-booked="">
                    {h(current.booked)} / {h(current.capacity)}
                  </span>
                </>
              ) : null}
            </div>
            {current.note && current.status !== "off" ? <p data-sd-avail-note="">{current.note}</p> : null}
            {current.work.length ? (
              <ul data-sd-avail-work="" aria-label="Booked work">
                {current.work.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            ) : null}
            {props.onAction && current.status !== "off" ? (
              <div data-sd-avail-actions="">
                <Button size="sm" onClick={() => props.onAction?.(current)}>
                  {props.actionLabel ?? "Request time"}
                </Button>
              </div>
            ) : null}
          </div>
        ) : focusDay ? (
          <div key={focusDay} data-sd-avail-detail="">
            <div data-sd-avail-detail-head="">
              <div data-sd-avail-detail-title="">
                <strong>{availabilityDay(focusDay, props.locale).long}</strong>
                <span>
                  {dayPeople.length} of {people.length} with time, {h(free)} free
                </span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Clear focused day"
                onClick={() => {
                  focus(`thead th[data-date="${focusDay}"] [data-sd-avail-day]`)
                  setDay(null)
                  setCompactDayView(false)
                }}
              >
                {closeIcon}
              </Button>
            </div>
            {dayPeople.length ? (
              <ul data-sd-avail-people="" aria-label="People with time">
                {dayPeople.map((cell) => (
                  <li key={cell.person.id}>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`${cell.person.name}: ${availabilityDescribe(cell, props.locale)}`}
                      onClick={() => {
                        focus(cellSelector(cell.person.id, cell.date))
                        select(cell)
                      }}
                    >
                      <span>{cell.person.name}</span>
                      <span data-sd-avail-hours="">{h(cell.free)}</span>
                    </Button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
      <span data-sd-avail-sr="" role="status" aria-live="polite">
        {range}: {h(free)} free{focusDay ? ` on ${availabilityDay(focusDay, props.locale).long}` : ""}
      </span>
    </section>
  )
}
