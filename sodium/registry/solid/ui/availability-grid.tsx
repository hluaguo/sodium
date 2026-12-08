import { createMemo, createSignal, createUniqueId, For, Show } from "solid-js"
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

function controlled<T>(value: () => T | undefined, initial: () => T, onChange: () => ((value: T) => void) | undefined) {
  const [inner, setInner] = createSignal<T>(initial)
  const get = () => {
    const outer = value()
    return outer === undefined ? inner() : outer
  }
  const set = (next: T) => {
    if (value() === undefined) setInner(() => next)
    onChange()?.(next)
  }
  return [get, set] as const
}

const EVERYONE = "__everyone"
const ALL_DATES = "__all_dates"

const closeIcon = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
)

/**
 * Team capacity over the next working days. Page through time, narrow to a
 * team or to people with room, focus a day, and open any person's day for
 * what fills it.
 */
export function AvailabilityGrid(props: AvailabilityGridProps) {
  const id = createUniqueId()
  const today = () => props.today ?? availabilityToday()
  const [start, setStart] = controlled(
    () => props.start,
    () => props.defaultStart ?? availabilityWeekStart(props.today ?? availabilityToday()),
    () => props.onStartChange,
  )
  const [day, setDay] = controlled<string | null>(
    () => props.day,
    () => props.defaultDay ?? null,
    () => props.onDayChange,
  )
  const [group, setGroup] = controlled<string | null>(
    () => props.group,
    () => props.defaultGroup ?? null,
    () => props.onGroupChange,
  )
  const [availableOnly, setAvailableOnly] = controlled(
    () => props.availableOnly,
    () => props.defaultAvailableOnly ?? false,
    () => props.onAvailableOnlyChange,
  )
  const [selected, setSelected] = controlled<AvailabilitySelection | null>(
    () => props.selected,
    () => props.defaultSelected ?? null,
    () => props.onSelectedChange,
  )
  const [compactDayView, setCompactDayView] = createSignal(false)
  const [roving, setRoving] = createSignal<string | null>(null)
  let table: HTMLTableElement | undefined

  const h = (hours: number) => availabilityHours(hours, props.locale)
  const dates = createMemo(() => availabilityDates(start(), props.days, props.weekends))
  const index = createMemo(() => availabilityIndex(props.entries))
  const cellOf = (person: AvailabilityPerson, date: string) => availabilityCell(person, date, index(), props.capacity)
  const focusDay = createMemo(() => {
    const value = day()
    return value && dates().includes(value) ? value : null
  })
  const viewDate = createMemo(() => (compactDayView() ? focusDay() : null))
  const shownDates = createMemo(() => (viewDate() ? [viewDate()!] : dates()))
  const dayItems = createMemo(() => [
    { value: ALL_DATES, label: "All dates" },
    ...dates().map((value) => ({ value, label: availabilityDay(value, props.locale).long })),
  ])
  const groups = createMemo(() => availabilityGroups(props.people))
  const groupItems = createMemo(() => [
    { value: EVERYONE, label: "Everyone" },
    ...groups().map((value) => ({ value, label: value })),
  ])
  const people = createMemo(() =>
    props.people.filter(
      (person) =>
        (!group() || person.group === group()) &&
        (!availableOnly() || (focusDay() ? [focusDay()!] : dates()).some((date) => cellOf(person, date).free > 0)),
    ),
  )
  const grid = createMemo(() => people().map((person) => dates().map((date) => cellOf(person, date))))
  const totals = createMemo(() => dates().map((_, col) => grid().reduce((sum, row) => sum + row[col].free, 0)))
  const free = createMemo(() =>
    focusDay() ? totals()[dates().indexOf(focusDay()!)] : totals().reduce((sum, value) => sum + value, 0),
  )
  const range = createMemo(() => availabilityRange(dates()[0], dates()[dates().length - 1], props.locale))
  const current = createMemo(() => {
    const value = selected()
    const person = value && props.people.find((item) => item.id === value.person)
    return value && person && dates().includes(value.date) ? cellOf(person, value.date) : null
  })
  const dayPeople = createMemo(() => {
    const value = focusDay()
    if (!value) return []
    return grid()
      .map((row) => row[dates().indexOf(value)])
      .filter((cell) => cell.free > 0)
      .sort((a, b) => b.free - a.free)
  })
  const tabStop = createMemo(() => {
    const key = roving()
    if (key && people()[Number(key.split(":")[0])] && shownDates()[Number(key.split(":")[1])]) return key
    const value = current()
    const row = value ? people().indexOf(value.person) : -1
    return row >= 0 && value && shownDates().includes(value.date) ? `${row}:${shownDates().indexOf(value.date)}` : "0:0"
  })

  const focus = (selector: string) =>
    requestAnimationFrame(() => {
      ;(
        table?.querySelector<HTMLElement>(selector) ??
        table?.querySelector<HTMLElement>('[data-sd-avail-cell][tabindex="0"]')
      )?.focus()
    })
  const cellSelector = (person: string, date: string) =>
    `[data-sd-avail-cell][data-person="${CSS.escape(person)}"][data-date="${date}"]`

  function chooseDayView(value: string | null) {
    const next = value && value !== ALL_DATES ? value : null
    setCompactDayView(next !== null)
    setDay(next)
    setRoving(null)
    if (next && selected()?.date !== next) setSelected(null)
  }

  function select(cell: AvailabilityCell) {
    const value = selected()
    setSelected(
      value && value.person === cell.person.id && value.date === cell.date
        ? null
        : { person: cell.person.id, date: cell.date },
    )
  }

  function onGridKeyDown(event: KeyboardEvent) {
    const target = availabilityGridKey(event, table)
    if (!target) return
    event.preventDefault()
    target.focus()
  }

  return (
    <section
      data-slot="availability-grid"
      data-day-view={viewDate() ? "" : undefined}
      data-sodium-block=""
      aria-labelledby={`${id}-title`}
    >
      <header data-slot="availability-grid-header">
        <div data-slot="availability-grid-heading">
          <h2 id={`${id}-title`} data-slot="availability-grid-title">
            {props.label ?? "Availability"}
          </h2>
          <span data-slot="availability-grid-summary">
            <AnimatedNumber value={Math.round(free())} label="Free hours" /> h free
          </span>
        </div>
        <div data-slot="availability-grid-pager" role="group" aria-label="Dates">
          <Button
            variant="outline"
            size="sm"
            focusableWhenDisabled
            disabled={dates().includes(today())}
            onClick={() => {
              setStart(availabilityWeekStart(today()))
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
              setStart(availabilityShift(start(), props.days, props.weekends, -1))
              setRoving(null)
              setCompactDayView(false)
            }}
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
              <path d="M10 3.5 5.5 8l4.5 4.5" />
            </svg>
          </Button>
          <span data-sd-avail-range="">{range()}</span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next dates"
            onClick={() => {
              setStart(availabilityShift(start(), props.days, props.weekends, 1))
              setRoving(null)
              setCompactDayView(false)
            }}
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
              <path d="M6 3.5 10.5 8 6 12.5" />
            </svg>
          </Button>
        </div>
      </header>

      <div data-slot="availability-grid-toolbar">
        <Show when={groups().length}>
          <div data-sd-avail-team="">
            <Select
              items={groupItems()}
              value={group() ?? EVERYONE}
              onValueChange={(value) => setGroup(!value || value === EVERYONE ? null : value)}
            >
              <SelectTrigger aria-label="Team" />
              <SelectContent>
                <For each={groupItems()}>{(item) => <SelectItem value={item.value}>{item.label}</SelectItem>}</For>
              </SelectContent>
            </Select>
          </div>
        </Show>
        <Toggle
          variant="outline"
          size="sm"
          pressed={availableOnly()}
          onPressedChange={(pressed) => setAvailableOnly(pressed)}
        >
          Has capacity
        </Toggle>
        <div data-sd-avail-day-view="">
          <Select
            items={dayItems()}
            value={viewDate() ?? ALL_DATES}
            onValueChange={(value) => chooseDayView(typeof value === "string" ? value : null)}
          >
            <SelectTrigger aria-label="Day view" />
            <SelectContent>
              <For each={dayItems()}>{(item) => <SelectItem value={item.value}>{item.label}</SelectItem>}</For>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div data-slot="availability-grid-scroll">
        <table ref={table} data-slot="availability-grid-table" onKeyDown={onGridKeyDown}>
          <caption data-sd-avail-sr="">
            {props.label ?? "Availability"}, {range()}
          </caption>
          <thead>
            <tr>
              <th scope="col" data-sd-avail-corner="">
                <span data-sd-avail-sr="">Person</span>
              </th>
              <For each={shownDates()}>
                {(date, col) => {
                  const label = () => availabilityDay(date, props.locale)
                  return (
                    <th
                      scope="col"
                      data-date={date}
                      data-today={date === today() ? "" : undefined}
                      data-focus={focusDay() === date ? "" : undefined}
                      data-week-start={col() > 0 && availabilityIsMonday(date) ? "" : undefined}
                      aria-current={date === today() ? "date" : undefined}
                    >
                      <Toggle
                        data-sd-avail-day=""
                        size="sm"
                        aria-label={label().long}
                        pressed={focusDay() === date}
                        onPressedChange={(pressed) => {
                          setDay(pressed ? date : null)
                          if (!pressed) setCompactDayView(false)
                        }}
                      >
                        <span data-sd-avail-weekday="">{label().weekday}</span>
                        <span data-sd-avail-date="">{label().number}</span>
                      </Toggle>
                    </th>
                  )
                }}
              </For>
            </tr>
          </thead>
          <tbody>
            <For
              each={people()}
              fallback={
                <tr>
                  <td data-slot="availability-grid-empty" colspan={shownDates().length + 1}>
                    No one matches
                  </td>
                </tr>
              }
            >
              {(person, row) => (
                <tr data-slot="availability-grid-row">
                  <th scope="row" data-sd-avail-person="">
                    <Avatar size="sm">
                      <Show when={person.avatar}>
                        <AvatarImage src={person.avatar} alt="" />
                      </Show>
                      <AvatarFallback>{availabilityInitials(person.name)}</AvatarFallback>
                    </Avatar>
                    <span data-sd-avail-name="">
                      <span>{person.name}</span>
                      <Show when={person.role}>
                        <span data-sd-avail-role="">{person.role}</span>
                      </Show>
                    </span>
                  </th>
                  <For each={shownDates()}>
                    {(date, col) => {
                      const cell = createMemo(() => cellOf(person, date))
                      const key = () => `${row()}:${col()}`
                      const isSelected = () => current()?.person.id === person.id && current()?.date === date
                      return (
                        <td
                          data-focus={focusDay() === date ? "" : undefined}
                          data-week-start={col() > 0 && availabilityIsMonday(date) ? "" : undefined}
                          data-dim={focusDay() && focusDay() !== date ? "" : undefined}
                        >
                          <Button
                            data-sd-avail-cell=""
                            data-person={person.id}
                            data-date={date}
                            data-status={cell().status}
                            data-row={row()}
                            data-col={col()}
                            variant="ghost"
                            tabindex={tabStop() === key() ? 0 : -1}
                            aria-pressed={isSelected() ? "true" : "false"}
                            aria-label={`${person.name}, ${availabilityDay(date, props.locale).long}: ${availabilityDescribe(cell(), props.locale)}`}
                            onFocus={() => {
                              setRoving(key())
                            }}
                            onClick={() => select(cell())}
                          >
                            <span data-sd-avail-meter="" aria-hidden="true">
                              <span data-sd-avail-fill="" style={{ "--sd-avail-load": String(cell().load) }} />
                            </span>
                            <span data-sd-avail-compact-hours="">
                              {cell().status === "off"
                                ? "Off"
                                : cell().status === "over"
                                  ? h(cell().booked - cell().capacity) + " over"
                                  : cell().status === "full"
                                    ? "Full"
                                    : h(cell().free) + " free"}
                            </span>
                          </Button>
                        </td>
                      )
                    }}
                  </For>
                </tr>
              )}
            </For>
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Free</th>
              <For each={shownDates()}>
                {(date, col) => (
                  <td
                    data-focus={focusDay() === date ? "" : undefined}
                    data-week-start={col() > 0 && availabilityIsMonday(date) ? "" : undefined}
                  >
                    {h(totals()[dates().indexOf(date)] ?? 0)}
                  </td>
                )}
              </For>
            </tr>
          </tfoot>
        </table>
      </div>

      <div data-slot="availability-grid-details" role="region" aria-label="Details">
        <Show
          when={current()}
          keyed
          fallback={
            <Show when={focusDay()} keyed>
              {(date) => (
                <div data-sd-avail-detail="">
                  <div data-sd-avail-detail-head="">
                    <div data-sd-avail-detail-title="">
                      <strong>{availabilityDay(date, props.locale).long}</strong>
                      <span>
                        {dayPeople().length} of {people().length} with time, {h(free())} free
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Clear focused day"
                      onClick={() => {
                        focus(`thead th[data-date="${date}"] [data-sd-avail-day]`)
                        setDay(null)
                        setCompactDayView(false)
                      }}
                    >
                      {closeIcon()}
                    </Button>
                  </div>
                  <Show when={dayPeople().length}>
                    <ul data-sd-avail-people="" aria-label="People with time">
                      <For each={dayPeople()}>
                        {(cell) => (
                          <li>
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
                        )}
                      </For>
                    </ul>
                  </Show>
                </div>
              )}
            </Show>
          }
        >
          {(cell) => (
            <div data-sd-avail-detail="" data-status={cell.status}>
              <div data-sd-avail-detail-head="">
                <Avatar size="md">
                  <Show when={cell.person.avatar}>
                    <AvatarImage src={cell.person.avatar} alt="" />
                  </Show>
                  <AvatarFallback>{availabilityInitials(cell.person.name)}</AvatarFallback>
                </Avatar>
                <div data-sd-avail-detail-title="">
                  <strong>{cell.person.name}</strong>
                  <span>{availabilityDay(cell.date, props.locale).long}</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Close details"
                  onClick={() => {
                    focus(cellSelector(cell.person.id, cell.date))
                    setSelected(null)
                  }}
                >
                  {closeIcon()}
                </Button>
              </div>
              <div data-sd-avail-load="">
                <span data-sd-avail-status="">{availabilityDescribe(cell, props.locale)}</span>
                <Show when={cell.status !== "off"}>
                  <span data-sd-avail-bar="" aria-hidden="true">
                    <span style={{ "--sd-avail-load": String(cell.load) }} />
                  </span>
                  <span data-sd-avail-booked="">
                    {h(cell.booked)} / {h(cell.capacity)}
                  </span>
                </Show>
              </div>
              <Show when={cell.note && cell.status !== "off"}>
                <p data-sd-avail-note="">{cell.note}</p>
              </Show>
              <Show when={cell.work.length}>
                <ul data-sd-avail-work="" aria-label="Booked work">
                  <For each={cell.work}>{(item) => <li>{item}</li>}</For>
                </ul>
              </Show>
              <Show when={props.onAction && cell.status !== "off"}>
                <div data-sd-avail-actions="">
                  <Button size="sm" onClick={() => props.onAction?.(cell)}>
                    {props.actionLabel ?? "Request time"}
                  </Button>
                </div>
              </Show>
            </div>
          )}
        </Show>
      </div>
      <span data-sd-avail-sr="" role="status" aria-live="polite">
        {range()}: {h(free())} free{focusDay() ? ` on ${availabilityDay(focusDay()!, props.locale).long}` : ""}
      </span>
    </section>
  )
}
