import { createMemo, createSignal, createUniqueId, For, Show } from "solid-js"
import { Button } from "./button"
import {
  studyInterval,
  studyIntervalLabel,
  studyRate,
  studyRatingKey,
  studyRatingLabel,
  studyRatings,
  studyRequeues,
  studyReviewed,
  studySegments,
  studyStart,
  studySummary,
  studyTyping,
  studyUndo,
  type StudyCard,
  type StudyRating,
  type StudySessionProps,
  type StudyState,
} from "@/lib/sodium-study-session"
import "./study-session.css"

export type { StudyCard, StudyRating, StudyReview, StudySessionProps, StudySummary } from "@/lib/sodium-study-session"

const UndoIcon = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M5.5 4 3 6.5 5.5 9" />
    <path d="M3 6.5h6.5a3.5 3.5 0 0 1 0 7H7" />
  </svg>
)

/**
 * A flashcard round built on retrieval practice: recall, turn the card, then
 * say how well you knew it. Missed cards come back a few cards later so they're
 * relearned in the same sitting, and the summary lists what to revisit.
 */
export function StudySession(props: StudySessionProps) {
  const id = createUniqueId()
  const [state, setState] = createSignal<StudyState>(() => studyStart(props.cards.map((card) => card.id)))
  const [side, setSide] = createSignal<"front" | "back">("front")
  const [revealed, setRevealed] = createSignal(false)
  const [announcement, setAnnouncement] = createSignal("")
  let root: HTMLElement | undefined

  const byId = createMemo(() => new Map(props.cards.map((card) => [card.id, card])))
  const finished = createMemo(() => state().ended || !state().queue.length)
  const shown = createMemo(() => {
    const now = state()
    const card = finished() ? undefined : byId().get(now.queue[0])
    return card ? { card, step: now.history.length, repeat: (now.attempts[card.id] ?? 0) > 0 } : undefined
  })
  const segments = createMemo(() => studySegments(state()))
  const reviewed = createMemo(() => studyReviewed(state()))
  const total = () => state().round.length
  const summary = createMemo(() => studySummary(state()))
  const relearn = () => props.relearn ?? 2
  const schedule = (card: StudyCard, rating: StudyRating) =>
    Math.max(0, (props.schedule ?? studyInterval)(card, rating))

  const option = (card: StudyCard, rating: StudyRating) => {
    const requeued = studyRequeues(state(), card.id, rating, relearn())
    const days = schedule(card, rating)
    const when = studyIntervalLabel(days, requeued, props.locale)
    const label = studyRatingLabel[rating]
    const long = requeued ? "Again in this session" : `Next review ${when.long}`
    return { short: when.short, long, said: `${label}. ${long}` }
  }

  const focus = (selector: string) => requestAnimationFrame(() => root?.querySelector<HTMLElement>(selector)?.focus())
  const focusWithin = () => !!root?.contains(root.ownerDocument.activeElement)

  function turn() {
    const next = side() === "front" ? "back" : "front"
    setSide(next)
    if (next === "back") setRevealed(true)
    setAnnouncement(next === "back" ? "Answer shown" : "Question shown")
  }

  function rate(rating: StudyRating) {
    const current = shown()
    if (!current || !revealed()) return
    const interval = schedule(current.card, rating)
    const result = studyRate(state(), current.card, rating, interval, relearn(), props.relearnGap ?? 3)
    const keepFocus = focusWithin()
    setState(result.state)
    setSide("front")
    setRevealed(false)
    props.onReview?.(result.review)
    const said = option(current.card, rating).said
    if (!result.state.queue.length) {
      props.onComplete?.(studySummary(result.state))
      setAnnouncement(`${said}. Session complete`)
      if (keepFocus) focus("[data-sd-study-summary-title]")
    } else {
      setAnnouncement(said)
      if (keepFocus) focus("[data-sd-study-turn]")
    }
  }

  function undo() {
    const result = studyUndo(state())
    if (!result) return
    const keepFocus = focusWithin()
    setState(result.state)
    setSide("back")
    setRevealed(true)
    props.onUndo?.(result.review)
    setAnnouncement(`Undone: ${studyRatingLabel[result.review.rating]}`)
    if (keepFocus) focus("[data-sd-study-turn]")
  }

  function end() {
    const next = { ...state(), ended: true }
    setState(next)
    props.onComplete?.(studySummary(next))
    setAnnouncement("Session ended")
    focus("[data-sd-study-summary-title]")
  }

  function restart(ids: string[], reason: "resume" | "revisit" | "restart") {
    setState(reason === "resume" ? { ...state(), ended: false } : studyStart(ids))
    setSide("front")
    setRevealed(false)
    props.onRestart?.(ids, reason)
    setAnnouncement("")
    focus("[data-sd-study-turn]")
  }

  function onKeyDown(event: KeyboardEvent) {
    if (finished() || studyTyping(event)) return
    const rating = studyRatingKey(event)
    if (rating && revealed()) {
      event.preventDefault()
      rate(rating)
    } else if (event.key === " " && !(event.target as HTMLElement).closest("button, a, [role='button']")) {
      event.preventDefault()
      turn()
    }
  }

  return (
    <section
      ref={root}
      data-slot="study-session"
      data-sodium-block=""
      data-view={finished() ? "summary" : "card"}
      aria-labelledby={`${id}-title`}
      onKeyDown={onKeyDown}
    >
      <header data-slot="study-session-header">
        <div data-slot="study-session-heading">
          <h2 id={`${id}-title`} data-slot="study-session-title">
            {props.label ?? "Study session"}
          </h2>
          <span data-slot="study-session-count" aria-hidden="true">
            {reviewed()}
            <span data-sd-study-total="">/{total()}</span>
          </span>
        </div>
        <div data-slot="study-session-tools">
          <Show when={state().history.length && !state().ended}>
            <Button data-sd-study-undo="" variant="ghost" size="icon" aria-label="Undo last rating" onClick={undo}>
              <UndoIcon />
            </Button>
          </Show>
          <Show when={!finished()}>
            <Button data-sd-study-end="" variant="ghost" size="sm" onClick={end}>
              End session
            </Button>
          </Show>
        </div>
      </header>

      <div
        data-slot="study-session-progress"
        role="progressbar"
        aria-label="Cards reviewed"
        aria-valuemin="0"
        aria-valuemax={total()}
        aria-valuenow={reviewed()}
        aria-valuetext={`${reviewed()} of ${total()} cards reviewed`}
        data-dense={total() > 24 ? "" : undefined}
      >
        <For each={segments()}>
          {(segment) => (
            <span
              data-sd-study-segment=""
              data-rating={segment.rating}
              data-current={segment.current ? "" : undefined}
              data-returning={segment.returning ? "" : undefined}
            >
              <span data-sd-study-fill="" />
            </span>
          )}
        </For>
      </div>

      <Show when={!finished()} fallback={<Summary />}>
        <div data-slot="study-session-stage">
          <Show when={shown()} keyed>
            {(view) => (
              <div
                data-slot="study-session-card"
                id={`${id}-card`}
                data-side={side()}
                data-repeat={view.repeat ? "" : undefined}
              >
                <div data-sd-study-flip="">
                  <div
                    data-sd-study-face="front"
                    aria-hidden={side() === "back" ? "true" : undefined}
                    inert={side() === "back"}
                  >
                    <Show when={view.card.topic || view.repeat}>
                      <span data-sd-study-topic="">
                        <Show when={view.card.topic}>
                          <span>{view.card.topic}</span>
                        </Show>
                        <Show when={view.repeat}>
                          <span data-sd-study-again="">Again</span>
                        </Show>
                      </span>
                    </Show>
                    <p data-sd-study-prompt="">{view.card.prompt}</p>
                  </div>
                  <div
                    data-sd-study-face="back"
                    aria-hidden={side() === "front" ? "true" : undefined}
                    inert={side() === "front"}
                  >
                    <p data-sd-study-answer="">{view.card.answer}</p>
                    <Show when={view.card.detail}>
                      <p data-sd-study-detail="">{view.card.detail}</p>
                    </Show>
                  </div>
                </div>
              </div>
            )}
          </Show>
          <Button
            data-sd-study-turn=""
            variant="ghost"
            aria-controls={`${id}-card`}
            aria-keyshortcuts="Space"
            onClick={turn}
          >
            <span data-sd-study-turn-label="">{side() === "back" ? "Show question" : "Show answer"}</span>
          </Button>
        </div>

        <div
          data-slot="study-session-ratings"
          role="group"
          aria-label="How well you knew it"
          data-ready={revealed() ? "" : undefined}
        >
          <For each={studyRatings}>
            {(rating) => {
              const info = () => (shown() ? option(shown()!.card, rating.value) : { short: "", long: "" })
              return (
                <Button
                  data-sd-study-rate=""
                  data-rating={rating.value}
                  variant="outline"
                  disabled={!revealed()}
                  aria-label={rating.label}
                  aria-describedby={`${id}-${rating.value}`}
                  aria-keyshortcuts={rating.key}
                  onClick={() => rate(rating.value)}
                >
                  <span data-sd-study-rate-label="">
                    <span data-sd-study-dot="" aria-hidden="true" />
                    {rating.label}
                  </span>
                  <span data-sd-study-when="" aria-hidden="true">
                    {info().short}
                  </span>
                  <span data-sd-study-sr="" id={`${id}-${rating.value}`}>
                    {info().long}
                  </span>
                </Button>
              )
            }}
          </For>
        </div>
      </Show>
      <span data-sd-study-sr="" role="status" aria-live="polite">
        {announcement()}
      </span>
    </section>
  )

  function Summary() {
    const complete = () => summary().reason === "complete"
    return (
      <div data-slot="study-session-summary" data-reason={summary().reason}>
        <h3 data-sd-study-summary-title="" tabindex="-1">
          {complete() ? "Session complete" : "Session paused"}
        </h3>
        <dl data-sd-study-stats="">
          <For each={studyRatings.slice().reverse()}>
            {(rating) => (
              <div data-sd-study-stat="" data-rating={rating.value}>
                <dt>
                  <span data-sd-study-dot="" aria-hidden="true" />
                  {rating.label}
                </dt>
                <dd>{summary().counts[rating.value]}</dd>
              </div>
            )}
          </For>
        </dl>
        <Show when={summary().revisit.length}>
          <div data-sd-study-revisit="">
            <h4 id={`${id}-revisit`} data-sd-study-revisit-title="">
              To revisit
            </h4>
            <ul aria-labelledby={`${id}-revisit`}>
              <For each={summary().revisit}>
                {(cardId) => (
                  <li data-rating={summary().results[cardId]}>
                    <span data-sd-study-dot="" aria-hidden="true" />
                    <span data-sd-study-revisit-prompt="">{byId().get(cardId)?.prompt}</span>
                    <span data-sd-study-sr="">, {studyRatingLabel[summary().results[cardId]]}</span>
                  </li>
                )}
              </For>
            </ul>
          </div>
        </Show>
        <div data-sd-study-summary-actions="">
          <Show when={!complete() && state().queue.length}>
            <Button size="sm" onClick={() => restart([...new Set(state().queue)], "resume")}>
              Continue <span data-sd-study-left="">{new Set(state().queue).size} left</span>
            </Button>
          </Show>
          <Show when={summary().revisit.length}>
            <Button
              size="sm"
              variant={complete() ? "primary" : "secondary"}
              onClick={() => restart(summary().revisit, "revisit")}
            >
              Review {summary().revisit.length} again
            </Button>
          </Show>
          <Button
            size="sm"
            variant={complete() && !summary().revisit.length ? "primary" : "ghost"}
            onClick={() => restart(state().round, "restart")}
          >
            Start over
          </Button>
        </div>
      </div>
    )
  }
}
