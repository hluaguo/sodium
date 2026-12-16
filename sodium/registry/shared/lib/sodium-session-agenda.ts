import { flipKeyed } from "./sodium-flip"
import { scheduleDays, type ScheduleItem, type ScheduleOptions } from "./sodium-schedule"

export type AgendaSession = ScheduleItem & {
  title: string
  speaker?: string
  room?: string
  track?: string
  description?: string
}

export type SessionAgendaProps = ScheduleOptions & {
  sessions: readonly AgendaSession[]
  title?: string
  date?: string
  saved?: readonly string[]
  defaultSaved?: readonly string[]
  onSavedChange?: (ids: string[]) => void
}

export type AgendaDays = ReturnType<typeof scheduleDays<AgendaSession>>

export function agendaRows(
  days: AgendaDays,
  selected: ReadonlySet<string>,
  query: string,
  savedOnly: boolean,
  date?: string,
) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return days.flatMap((day) => {
    if (date && date !== day.date) return []
    const rows = day.rows.filter(({ item }) => {
      if (savedOnly && !selected.has(item.id)) return false
      if (!words.length) return true
      const haystack = [item.title, item.speaker, item.room, item.track, item.description].join(" ").toLowerCase()
      return words.every((word) => haystack.includes(word))
    })
    return rows.map((row, index) => ({
      ...row,
      first: index === 0,
      label: [row.item.title, day.label, row.start.time].join(", "),
      info: [row.item.speaker, row.item.room, row.item.track].filter(Boolean).join(" · "),
    }))
  })
}

export function agendaSelection(selected: ReadonlySet<string>, id: string, pressed: boolean) {
  const next = new Set(selected)
  if (pressed) next.add(id)
  else next.delete(id)
  return [...next]
}

export function reflowAgenda(root: HTMLElement | null, update: () => void) {
  flipKeyed(root, "[data-sd-agenda-key]", "data-sd-agenda-key", () => {
    update()
    return true
  })
}

export function keepBookmarkFocus(list: HTMLElement | null) {
  if (!list) return
  const active = list.ownerDocument.activeElement
  if (!(active instanceof HTMLElement) || !active.matches("[data-sd-bookmark]") || !list.contains(active)) return
  const controls = [...list.querySelectorAll<HTMLElement>("[data-sd-bookmark]")]
  const index = controls.indexOf(active)
  const next =
    controls[index + 1] ?? controls[index - 1] ?? list.parentElement?.querySelector<HTMLElement>("[data-sd-only-saved]")
  requestAnimationFrame(() => {
    if (!active.isConnected && list.ownerDocument.activeElement === list.ownerDocument.body) next?.focus()
  })
}
