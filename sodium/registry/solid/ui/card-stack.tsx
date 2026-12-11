import type { JSX } from "@solidjs/web"
import { createMemo, createSignal, For, Show } from "solid-js"
import {
  cardDeckTransform,
  cycleIndex,
  deckDeparts,
  departureSettled,
  relativeDepth,
  swipeStep,
  type CardStackItem as Item,
} from "@/lib/sodium-card-stack"
import { Button } from "./button"
import "./card-stack.css"

export type CardStackItem = Item<JSX.Element>
export type CardStackProps = {
  label?: string
  items: readonly CardStackItem[]
  onIndexChange?: (index: number) => void
}

export function CardStack(props: CardStackProps) {
  const [index, setIndex] = createSignal(0)
  const [drag, setDrag] = createSignal<number | null>(null)
  const [departure, setDeparture] = createSignal<{ index: number; direction: number }>()
  let stage: HTMLDivElement | undefined
  let gesture: { pointer: number; card: string; x: number; time: number; width: number } | null = null
  const count = () => props.items.length
  const active = createMemo(() => cycleIndex(index(), count()))
  const label = () => props.label ?? "Card stack"

  function resetDrag() {
    gesture = null
    setDrag(null)
  }

  function select(index: number) {
    resetDrag()
    const next = cycleIndex(index, count())
    if (next === active()) return
    setDeparture(deckDeparts(stage) ? { index: active(), direction: index > active() ? -1 : 1 } : undefined)
    setIndex(next)
    props.onIndexChange?.(next)
  }

  return (
    <section
      data-slot="card-stack"
      aria-label={label()}
      aria-roledescription="carousel"
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || !count()) return
        let next: number
        switch (event.key) {
          case "ArrowLeft":
            next = active() - 1
            break
          case "ArrowRight":
            next = active() + 1
            break
          case "Home":
            next = 0
            break
          case "End":
            next = count() - 1
            break
          default:
            return
        }
        event.preventDefault()
        select(next)
      }}
    >
      <header data-deck-header="">
        <strong>{label()}</strong>
        <span data-deck-counter="" aria-live="polite" aria-atomic="true">
          {String(count() ? active() + 1 : 0).padStart(2, "0")} / {String(count()).padStart(2, "0")}
        </span>
      </header>
      <Show when={count() > 0} fallback={<p data-deck-empty="">No cards</p>}>
        <div
          ref={stage}
          data-deck-stage=""
          role="group"
          tabindex={0}
          aria-label="Specimen cards"
          data-dragging={drag() !== null ? "" : undefined}
          onTransitionEnd={(event) => departureSettled(event) && setDeparture(undefined)}
          onTransitionCancel={(event) => departureSettled(event) && setDeparture(undefined)}
          onPointerDown={(event) => {
            const card = (event.target as Element).closest<HTMLElement>("[data-deck-card]")
            if (count() < 2 || gesture || event.button !== 0 || !event.isPrimary || card?.dataset.depth !== "0") return
            gesture = {
              pointer: event.pointerId,
              card: props.items[active()].id,
              x: event.clientX,
              time: event.timeStamp,
              width: card.offsetWidth,
            }
            event.currentTarget.setPointerCapture(event.pointerId)
            setDrag(0)
          }}
          onPointerMove={(event) => {
            const start = gesture
            if (start?.pointer === event.pointerId) setDrag(event.clientX - start.x)
          }}
          onPointerUp={(event) => {
            const start = gesture
            if (start?.pointer !== event.pointerId) return
            const step = swipeStep(event.clientX - start.x, event.timeStamp - start.time, start.width)
            if (step && props.items[active()]?.id === start.card) select(active() + step)
            else resetDrag()
          }}
          onLostPointerCapture={(event) => {
            if (gesture?.pointer === event.pointerId) resetDrag()
          }}
          onPointerCancel={(event) => {
            if (gesture?.pointer === event.pointerId) resetDrag()
          }}
          onClick={(event) => {
            const card = (event.target as Element).closest<HTMLElement>("[data-deck-card]")
            if (card && card.dataset.depth !== "0") select(Number(card.dataset.deckCard))
          }}
        >
          <For each={props.items}>
            {(item, i) => {
              const depth = createMemo(() => relativeDepth(i(), active(), count()))
              return (
                <article
                  data-deck-card={i()}
                  data-depth={depth()}
                  aria-hidden={depth() ? "true" : undefined}
                  data-departing={departure()?.index === i() ? "" : undefined}
                  style={cardDeckTransform(
                    depth(),
                    drag() ?? 0,
                    departure()?.index === i() ? departure()!.direction : 0,
                  )}
                >
                  <Show when={item.artwork}>
                    <div data-deck-art="" aria-hidden="true">
                      {item.artwork?.()}
                    </div>
                  </Show>
                  <div data-deck-caption="">
                    <Show when={item.reference}>
                      <span data-deck-reference="">{item.reference}</span>
                    </Show>
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                  </div>
                </article>
              )
            }}
          </For>
        </div>
        <div data-deck-controls="" role="group" aria-label="Card navigation">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous card"
            disabled={count() < 2}
            onClick={() => select(active() - 1)}
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="M10 3 5 8l5 5" />
            </svg>
          </Button>
          <div data-deck-indicators="">
            <For each={props.items}>
              {(item, i) => (
                <Button
                  variant="ghost"
                  size="icon"
                  data-deck-dot=""
                  aria-label={`Card ${i() + 1}: ${item.title}`}
                  aria-current={i() === active() ? "true" : undefined}
                  onClick={() => select(i())}
                />
              )}
            </For>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next card"
            disabled={count() < 2}
            onClick={() => select(active() + 1)}
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="m6 3 5 5-5 5" />
            </svg>
          </Button>
        </div>
      </Show>
    </section>
  )
}
