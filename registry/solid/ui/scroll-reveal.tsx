import type { JSX } from "@solidjs/web"
import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js"
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/solid/segmented-control"
import { Button } from "./button"
import {
  clampRevealStagger,
  formatChapterCounter,
  isScrollRevealDirection,
  isScrollRevealEffect,
  nextReplayPhase,
  resolveChapterId,
  resolveChapterIndex,
  scrollViewportToChapter,
  SCROLL_REVEAL_DIRECTIONS,
  SCROLL_REVEAL_EFFECTS,
  type ScrollRevealCardBase,
  type ScrollRevealChapterBase,
  type ScrollRevealDirection,
  type ScrollRevealEffect,
  type ScrollRevealReplayPhase,
} from "@/lib/sodium-scroll-reveal"
import "./scroll-reveal.css"

export type {
  ScrollRevealEffect,
  ScrollRevealDirection,
  ScrollRevealLayout,
  ScrollRevealRatio,
  ScrollRevealMeta,
} from "@/lib/sodium-scroll-reveal"
export type ScrollRevealCard = ScrollRevealCardBase & { preview?: () => JSX.Element }
export type ScrollRevealChapter = ScrollRevealChapterBase<ScrollRevealCard>
export type ScrollRevealProps = {
  chapters: ScrollRevealChapter[]
  label?: string
  value?: string
  defaultValue?: string
  onValueChange?: (id: string, details: { reason: "scroll" | "navigation" }) => void
  effect?: ScrollRevealEffect
  defaultEffect?: ScrollRevealEffect
  onEffectChange?: (effect: ScrollRevealEffect) => void
  direction?: ScrollRevealDirection
  defaultDirection?: ScrollRevealDirection
  onDirectionChange?: (direction: ScrollRevealDirection) => void
  showControls?: boolean
}

/** A contained editorial scroll surface. Each card has a stationary layout
 * wrapper and one scroll-timeline-driven artwork/caption layer. */
export function ScrollReveal(props: ScrollRevealProps) {
  const [active, setActive] = createSignal<string | undefined>(undefined)
  const [internalEffect, setEffect] = createSignal<ScrollRevealEffect | undefined>(undefined)
  const [internalDirection, setDirection] = createSignal<ScrollRevealDirection | undefined>(undefined)
  const [phase, setPhase] = createSignal<ScrollRevealReplayPhase | undefined>(undefined)
  const chapterId = createMemo(() => resolveChapterId(props.chapters, active() ?? props.value ?? props.defaultValue))
  const effect = createMemo(() => props.effect ?? internalEffect() ?? props.defaultEffect ?? "rise")
  const direction = createMemo(() => props.direction ?? internalDirection() ?? props.defaultDirection ?? "up")
  let viewport!: HTMLDivElement
  let navigationTarget: string | undefined

  function report(id: string, reason: "scroll" | "navigation") {
    if (id === chapterId()) return
    setActive(id)
    setPhase(undefined)
    props.onValueChange?.(id, { reason })
  }
  function goTo(id: string | null) {
    if (!id || !props.chapters.some((chapter) => chapter.id === id)) return
    report(id, "navigation")
    navigationTarget = id
    scrollViewportToChapter(viewport, id)
  }
  function onScroll() {
    if (!viewport) return
    const next = revealChapterAtViewport(viewport)
    if (navigationTarget && next !== navigationTarget) return
    navigationTarget = undefined
    if (next) report(next, "scroll")
  }
  function replay() {
    navigationTarget = chapterId()
    scrollViewportToChapter(viewport, chapterId())
    setPhase((previous) => nextReplayPhase(previous))
  }
  function interrupt() {
    navigationTarget = undefined
    setPhase(undefined)
  }
  onSettled(() => {
    if (chapterId() !== props.chapters[0]?.id) scrollViewportToChapter(viewport, chapterId())
  })
  createEffect(
    () => props.value,
    (value) => {
      if (value !== undefined && viewport && value !== chapterId()) goTo(value)
    },
  )

  return (
    <section
      data-slot="scroll-reveal"
      data-sodium-block=""
      aria-label={props.label ?? "Scroll reveal"}
      data-effect={effect()}
      data-direction={direction()}
      data-replay={phase()}
    >
      <div data-sd-reveal-toolbar="">
        <div data-sd-reveal-row="">
          <div data-sd-reveal-head="">
            <span data-sd-reveal-counter="">
              {formatChapterCounter(resolveChapterIndex(props.chapters, chapterId()), props.chapters.length)}
            </span>
            <strong data-sd-reveal-title="">{props.label ?? "Scroll reveal"}</strong>
          </div>
          <Button
            variant="outline"
            size="sm"
            data-sd-reveal-replay=""
            aria-label="Replay chapter"
            onClick={replay}
            disabled={!props.chapters.length}
          >
            <ReplayIcon />
            Replay
          </Button>
        </div>
        <Show when={props.showControls ?? true}>
          <div data-sd-reveal-controls="">
            <div data-sd-reveal-control-group="">
              <SegmentedControl
                data-sd-reveal-segmented=""
                aria-label="Reveal effect"
                value={effect()}
                onValueChange={(value) => {
                  if (!isScrollRevealEffect(value)) return
                  if (props.effect === undefined) setEffect(value)
                  props.onEffectChange?.(value)
                  setPhase((previous) => nextReplayPhase(previous))
                }}
              >
                <SegmentedControlIndicator />
                <For each={SCROLL_REVEAL_EFFECTS}>
                  {(item) => <SegmentedControlItem value={item.value}>{item.label}</SegmentedControlItem>}
                </For>
              </SegmentedControl>
              <SegmentedControl
                data-sd-reveal-segmented=""
                aria-label="Reveal direction"
                value={direction()}
                onValueChange={(value) => {
                  if (!isScrollRevealDirection(value)) return
                  if (props.direction === undefined) setDirection(value)
                  props.onDirectionChange?.(value)
                  setPhase((previous) => nextReplayPhase(previous))
                }}
              >
                <SegmentedControlIndicator />
                <For each={SCROLL_REVEAL_DIRECTIONS}>
                  {(item) => <SegmentedControlItem value={item.value}>{item.label}</SegmentedControlItem>}
                </For>
              </SegmentedControl>
            </div>
            <SegmentedControl
              data-sd-reveal-segmented=""
              aria-label="Reveal chapter"
              value={chapterId() || null}
              onValueChange={goTo}
            >
              <SegmentedControlIndicator />
              <For each={props.chapters}>
                {(chapter) => (
                  <SegmentedControlItem value={chapter.id} aria-label={chapter.title}>
                    {chapter.index}
                  </SegmentedControlItem>
                )}
              </For>
            </SegmentedControl>
          </div>
        </Show>
      </div>
      <div data-sd-reveal-stage="">
        <div data-slot="scroll-reveal-progress" aria-hidden="true">
          <span data-sd-reveal-progress-bar="" />
        </div>
        <div
          data-slot="scroll-reveal-viewport"
          role="region"
          aria-label={`${props.label ?? "Scroll reveal"} content`}
          tabindex="0"
          ref={viewport}
          onScroll={onScroll}
          onWheel={interrupt}
          onPointerDown={interrupt}
          onKeyDown={interrupt}
        >
          <For each={props.chapters}>
            {(chapter) => (
              <section data-sd-reveal-chapter={chapter.id}>
                <div data-sd-reveal-chapter-head="">
                  <div data-sd-reveal-chapter-title-wrap="">
                    <span data-sd-reveal-chapter-index="">{chapter.index}</span>
                    <h3 data-slot="scroll-reveal-chapter-title" data-sd-reveal-chapter-title="">
                      {chapter.title}
                    </h3>
                  </div>
                  <Show when={chapter.summary}>
                    <p data-sd-reveal-chapter-summary="">{chapter.summary}</p>
                  </Show>
                </div>
                <div
                  data-slot="scroll-reveal-group"
                  data-layout={chapter.layout ?? "masonry"}
                  data-active={chapter.id === chapterId() ? "" : undefined}
                >
                  <For each={chapter.items}>
                    {(item, index) => (
                      <div
                        data-slot="scroll-reveal-item"
                        data-span={item.span}
                        data-tall={item.tall ? "" : undefined}
                        data-stagger={clampRevealStagger(item.stagger, index())}
                        data-effect={item.effect}
                        data-direction={item.direction}
                      >
                        <div data-slot="scroll-reveal-content">
                          <figure data-sd-reveal-plate="" data-ratio={item.ratio ?? "landscape"}>
                            <div data-sd-reveal-media="" aria-hidden="true">
                              <Show when={item.preview}>{item.preview?.()}</Show>
                            </div>
                            <figcaption data-sd-reveal-caption="">
                              <div data-sd-reveal-caption-top="">
                                <strong>{item.title}</strong>
                                <Show when={item.category}>
                                  <span>{item.category}</span>
                                </Show>
                              </div>
                              <Show when={item.note}>
                                <p data-sd-reveal-note="">{item.note}</p>
                              </Show>
                              <Show when={item.meta?.length}>
                                <dl data-sd-reveal-meta="">
                                  <For each={item.meta}>
                                    {(entry) => (
                                      <div>
                                        <dt>{entry.label}</dt>
                                        <dd>{entry.value}</dd>
                                      </div>
                                    )}
                                  </For>
                                </dl>
                              </Show>
                            </figcaption>
                          </figure>
                        </div>
                      </div>
                    )}
                  </For>
                </div>
              </section>
            )}
          </For>
        </div>
      </div>
    </section>
  )
}
function ReplayIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 3v4h4M3 7a5 5 0 1 1 .7 4" />
    </svg>
  )
}
function revealChapterAtViewport(viewport: HTMLElement) {
  const children = Array.from(viewport.querySelectorAll<HTMLElement>("[data-sd-reveal-chapter]"))
  if (viewport.scrollTop > 1 && viewport.scrollTop >= viewport.scrollHeight - viewport.clientHeight - 1)
    return children.at(-1)?.getAttribute("data-sd-reveal-chapter")
  const focus = viewport.getBoundingClientRect().top + viewport.clientHeight * 0.28
  return (children.findLast((el) => el.getBoundingClientRect().top <= focus) ?? children[0])?.getAttribute(
    "data-sd-reveal-chapter",
  )
}
