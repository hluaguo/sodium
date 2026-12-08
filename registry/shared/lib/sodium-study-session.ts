/** Framework-independent model for the Study Session block. */

/** How well the learner recalled a card, judged after seeing the answer. */
export type StudyRating = "missed" | "unsure" | "knew"

export type StudyCard = {
  id: string
  /** What the learner tries to recall. */
  prompt: string
  /** What the card turns over to. */
  answer: string
  /** Optional context under the answer: a rule, an example, a source. */
  detail?: string
  /** Shown small above the prompt. */
  topic?: string
  /** The card's current review interval in days. `0` or missing for a new card. */
  interval?: number
}

export type StudyReview = {
  card: StudyCard
  rating: StudyRating
  /** Days until the next review. `0` means later today. */
  interval: number
  /** 1 for the card's first look in this session, 2 for its second, and so on. */
  attempt: number
  /** Whether the card comes back later in this session. */
  requeued: boolean
}

export type StudySummary = {
  /** `"complete"` when every card was answered, `"ended"` when the learner stopped early. */
  reason: "complete" | "ended"
  /** Cards answered at least once. */
  reviewed: number
  /** Cards in the session. */
  total: number
  /** Each card's latest rating, by id. */
  results: Record<string, StudyRating>
  /** Latest ratings, counted. */
  counts: Record<StudyRating, number>
  /** Ids whose latest rating was `"missed"` or `"unsure"`, in session order. */
  revisit: string[]
  /** Ids not reached yet when the session ended early. */
  remaining: string[]
}

export type StudySessionProps = {
  cards: StudyCard[]
  /** Heading and accessible name. Defaults to "Study session". */
  label?: string
  /** Days until a card is due after a rating. Defaults to `studyInterval`. */
  schedule?: (card: StudyCard, rating: StudyRating) => number
  /**
   * How many times a missed card comes back in the same session before it waits
   * for the summary. Defaults to 2; `0` turns relearning off.
   */
  relearn?: number
  /** How many other cards come between a missed card and its return. Defaults to 3. */
  relearnGap?: number
  /** Called for every rating. Persist the interval here. */
  onReview?: (review: StudyReview) => void
  /** Called when the learner takes back their last rating. */
  onUndo?: (review: StudyReview) => void
  /** Called when the last card is answered or the learner ends the session. */
  onComplete?: (summary: StudySummary) => void
  /** Called when a new round starts from the summary, with its card ids. */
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
  /** Card ids in this round, in order. */
  round: string[]
  /** Ids still to answer; the first is on screen. Ids can repeat after a miss. */
  queue: string[]
  results: Record<string, StudyRating>
  /** Times each card has been shown and answered. */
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

/** A simple expanding schedule: a miss starts over, unsure grows slowly, knowing it grows fast. */
export function studyInterval(card: StudyCard, rating: StudyRating) {
  const base = Math.max(0, card.interval ?? 0)
  if (rating === "missed") return 0
  if (rating === "unsure") return Math.max(1, Math.round(base * 1.2))
  return base ? Math.max(base + 1, Math.round(base * 2.5)) : 3
}

/** Compact interval for the rating buttons (`<1d`, `4d`, `3w`, `2mo`) and a spoken one. */
export function studyIntervalLabel(days: number, requeued: boolean, locale?: string) {
  if (days <= 0) return { short: requeued ? "soon" : "<1d", long: requeued ? "again in this session" : "later today" }
  const unit = days >= 365 ? "year" : days >= 60 ? "month" : days >= 14 ? "week" : "day"
  const value = Math.round(days / { day: 1, week: 7, month: 30, year: 365 }[unit])
  const short = `${value}${{ day: "d", week: "w", month: "mo", year: "y" }[unit]}`
  return { short, long: new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(value, unit) }
}

/** Whether a rating now would bring the card back later in this session. */
export function studyRequeues(state: StudyState, id: string, rating: StudyRating, relearn = 2) {
  return rating === "missed" && (state.attempts[id] ?? 0) < relearn
}

/** Answers the card on screen. A miss puts it back a few cards later, so it's relearned in the same session. */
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

/** Takes back the last rating and puts that card back on screen. */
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

/** Cards that still come back in this session. */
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

/** Progress segment for each card in the round: its latest rating and whether it's on screen or coming back. */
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

/** Rating from a digit key, if the event is one of the rating shortcuts. */
export function studyRatingKey(event: KeyboardEvent): StudyRating | null {
  if (event.altKey || event.ctrlKey || event.metaKey) return null
  return studyRatings.find((rating) => rating.key === event.key)?.value ?? null
}

/** Whether a key press belongs to a text field and must not trigger shortcuts. */
export function studyTyping(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  return !!target?.closest?.("input, textarea, select, [contenteditable='true'], [contenteditable='']")
}
