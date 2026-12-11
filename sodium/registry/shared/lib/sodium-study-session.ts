export type StudyRating = "missed" | "unsure" | "knew"

export type StudyCard = {
  id: string
  prompt: string
  answer: string
  detail?: string
  topic?: string
  interval?: number
}

export type StudyReview = {
  card: StudyCard
  rating: StudyRating
  interval: number
  attempt: number
  requeued: boolean
}

export type StudySummary = {
  reason: "complete" | "ended"
  reviewed: number
  total: number
  results: Record<string, StudyRating>
  counts: Record<StudyRating, number>
  revisit: string[]
  remaining: string[]
}

export type StudySessionProps = {
  cards: StudyCard[]
  label?: string
  schedule?: (card: StudyCard, rating: StudyRating) => number
  relearn?: number
  relearnGap?: number
  onReview?: (review: StudyReview) => void
  onUndo?: (review: StudyReview) => void
  onComplete?: (summary: StudySummary) => void
  onRestart?: (ids: string[], reason: "resume" | "revisit" | "restart") => void
  locale?: string
}

type Entry = {
  review: StudyReview
  queue: string[]
  results: Record<string, StudyRating>
  attempts: Record<string, number>
}

export type StudyState = {
  round: string[]
  queue: string[]
  results: Record<string, StudyRating>
  attempts: Record<string, number>
  history: Entry[]
  ended: boolean
}

export const studyRatings: { value: StudyRating; label: string; key: string }[] = [
  { value: "missed", label: "Missed", key: "1" },
  { value: "unsure", label: "Unsure", key: "2" },
  { value: "knew", label: "Knew it", key: "3" },
]

export const studyRatingLabel: Record<StudyRating, string> = { missed: "Missed", unsure: "Unsure", knew: "Knew it" }

export function studyStart(ids: string[]): StudyState {
  return { round: ids.slice(), queue: ids.slice(), results: {}, attempts: {}, history: [], ended: false }
}

export function studyInterval(card: StudyCard, rating: StudyRating) {
  const base = Math.max(0, card.interval ?? 0)
  if (rating === "missed") return 0
  if (rating === "unsure") return Math.max(1, Math.round(base * 1.2))
  return base ? Math.max(base + 1, Math.round(base * 2.5)) : 3
}

export function studyIntervalLabel(days: number, requeued: boolean, locale?: string) {
  if (days <= 0) return { short: requeued ? "soon" : "<1d", long: requeued ? "again in this session" : "later today" }
  const unit = days >= 365 ? "year" : days >= 60 ? "month" : days >= 14 ? "week" : "day"
  const value = Math.round(days / { day: 1, week: 7, month: 30, year: 365 }[unit])
  const short = `${value}${{ day: "d", week: "w", month: "mo", year: "y" }[unit]}`
  return { short, long: new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(value, unit) }
}

export function studyRequeues(state: StudyState, id: string, rating: StudyRating, relearn = 2) {
  return rating === "missed" && (state.attempts[id] ?? 0) < relearn
}

export function studyRate(
  state: StudyState,
  card: StudyCard,
  rating: StudyRating,
  interval: number,
  relearn = 2,
  gap = 3,
) {
  const requeued = studyRequeues(state, card.id, rating, relearn)
  const attempt = (state.attempts[card.id] ?? 0) + 1
  const queue = state.queue.slice(1)
  if (requeued) queue.splice(Math.min(queue.length, Math.max(0, gap)), 0, card.id)
  const review: StudyReview = { card, rating, interval, attempt, requeued }
  const next: StudyState = {
    ...state,
    queue,
    results: { ...state.results, [card.id]: rating },
    attempts: { ...state.attempts, [card.id]: attempt },
    history: [...state.history, { review, queue: state.queue, results: state.results, attempts: state.attempts }],
  }
  return { state: next, review }
}

export function studyUndo(state: StudyState) {
  const last = state.history.at(-1)
  if (!last) return null
  return {
    state: {
      ...state,
      queue: last.queue,
      results: last.results,
      attempts: last.attempts,
      history: state.history.slice(0, -1),
      ended: false,
    },
    review: last.review,
  }
}

export function studyPending(state: StudyState) {
  return new Set(state.queue)
}

export function studyReviewed(state: StudyState) {
  const pending = studyPending(state)
  return state.round.filter((id) => id in state.results && !pending.has(id)).length
}

export function studySummary(state: StudyState): StudySummary {
  const counts: Record<StudyRating, number> = { missed: 0, unsure: 0, knew: 0 }
  const results: Record<string, StudyRating> = {}
  for (const id of state.round) {
    const rating = state.results[id]
    if (!rating) continue
    results[id] = rating
    counts[rating]++
  }
  return {
    reason: state.queue.length ? "ended" : "complete",
    reviewed: Object.keys(results).length,
    total: state.round.length,
    results,
    counts,
    revisit: state.round.filter((id) => results[id] === "missed" || results[id] === "unsure"),
    remaining: state.round.filter((id) => !(id in results)),
  }
}

export function studySegments(state: StudyState) {
  const pending = studyPending(state)
  const current = state.ended ? undefined : state.queue[0]
  return state.round.map((id) => ({
    id,
    rating: state.results[id],
    current: id === current,
    returning: pending.has(id) && id in state.results,
  }))
}

export function studyRatingKey(event: KeyboardEvent): StudyRating | null {
  if (event.altKey || event.ctrlKey || event.metaKey) return null
  return studyRatings.find((rating) => rating.key === event.key)?.value ?? null
}

export function studyTyping(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  return !!target?.closest?.("input, textarea, select, [contenteditable='true'], [contenteditable='']")
}
