"use client"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/react/segmented-control"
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
export type ScrollRevealCard = ScrollRevealCardBase & { preview?: () => ReactNode }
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
  const [active, setActive] = useState<string | undefined>(undefined)
  const [internalEffect, setEffect] = useState<ScrollRevealEffect | undefined>(undefined)
  const [internalDirection, setDirection] = useState<ScrollRevealDirection | undefined>(undefined)
  const [phase, setPhase] = useState<ScrollRevealReplayPhase | undefined>(undefined)
  const chapterId = resolveChapterId(props.chapters, active ?? props.value ?? props.defaultValue)
  const effect = props.effect ?? internalEffect ?? props.defaultEffect ?? "rise"
  const direction = props.direction ?? internalDirection ?? props.defaultDirection ?? "up"
  const viewport = useRef<HTMLDivElement>(null)
  const navigationTarget = useRef<string | undefined>(undefined)

  function report(id: string, reason: "scroll" | "navigation") {
    if (id === chapterId) return
    setActive(id)
    setPhase(undefined)
    props.onValueChange?.(id, { reason })
  }
  function goTo(id: string | null) {
    if (!id || !props.chapters.some((chapter) => chapter.id === id)) return
    report(id, "navigation")
    navigationTarget.current = id
    scrollViewportToChapter(viewport.current, id)
  }
  function onScroll() {
    if (!viewport.current) return
    const next = revealChapterAtViewport(viewport.current)
    if (navigationTarget.current && next !== navigationTarget.current) return
    navigationTarget.current = undefined
    if (next) report(next, "scroll")
  }
  function replay() {
    navigationTarget.current = chapterId
    scrollViewportToChapter(viewport.current, chapterId)
    setPhase((previous) => nextReplayPhase(previous))
  }
  function interrupt() {
    navigationTarget.current = undefined
    setPhase(undefined)
  }
  useEffect(() => {
    if (chapterId !== props.chapters[0]?.id) scrollViewportToChapter(viewport.current, chapterId)
    // initial placement
  }, [])
  useEffect(() => {
    if (props.value !== undefined && props.value !== chapterId) goTo(props.value)
  }, [props.value])

  return (
    <section
      data-slot="scroll-reveal"
      data-sodium-block=""
      aria-label={props.label ?? "Scroll reveal"}
      data-effect={effect}
      data-direction={direction}
      data-replay={phase}
    >
      <div data-sd-reveal-toolbar="">
        <div data-sd-reveal-row="">
          <div data-sd-reveal-head="">
            <span data-sd-reveal-counter="">
              {formatChapterCounter(resolveChapterIndex(props.chapters, chapterId), props.chapters.length)}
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
        {(props.showControls ?? true) ? (
          <div data-sd-reveal-controls="">
            <div data-sd-reveal-control-group="">
              <SegmentedControl
                data-sd-reveal-segmented=""
                aria-label="Reveal effect"
                value={effect}
                onValueChange={(value) => {
                  if (!isScrollRevealEffect(value)) return
                  if (props.effect === undefined) setEffect(value)
                  props.onEffectChange?.(value)
                  setPhase((previous) => nextReplayPhase(previous))
                }}
              >
                <SegmentedControlIndicator />
                {SCROLL_REVEAL_EFFECTS.map((item) => (
                  <SegmentedControlItem key={item.value} value={item.value}>
                    {item.label}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
              <SegmentedControl
                data-sd-reveal-segmented=""
                aria-label="Reveal direction"
                value={direction}
                onValueChange={(value) => {
                  if (!isScrollRevealDirection(value)) return
                  if (props.direction === undefined) setDirection(value)
                  props.onDirectionChange?.(value)
                  setPhase((previous) => nextReplayPhase(previous))
                }}
              >
                <SegmentedControlIndicator />
                {SCROLL_REVEAL_DIRECTIONS.map((item) => (
                  <SegmentedControlItem key={item.value} value={item.value}>
                    {item.label}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            </div>
            <SegmentedControl
              data-sd-reveal-segmented=""
              aria-label="Reveal chapter"
              value={chapterId || null}
              onValueChange={goTo}
            >
              <SegmentedControlIndicator />
              {props.chapters.map((chapter) => (
                <SegmentedControlItem key={chapter.id} value={chapter.id} aria-label={chapter.title}>
                  {chapter.index}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </div>
        ) : null}
      </div>
      <div data-sd-reveal-stage="">
        <div data-slot="scroll-reveal-progress" aria-hidden="true">
          <span data-sd-reveal-progress-bar="" />
        </div>
        <div
          data-slot="scroll-reveal-viewport"
          role="region"
          aria-label={`${props.label ?? "Scroll reveal"} content`}
          tabIndex={0}
          ref={viewport}
          onScroll={onScroll}
          onWheel={interrupt}
          onPointerDown={interrupt}
          onKeyDown={interrupt}
        >
          {props.chapters.map((chapter) => (
            <section key={chapter.id} data-sd-reveal-chapter={chapter.id}>
              <div data-sd-reveal-chapter-head="">
                <div data-sd-reveal-chapter-title-wrap="">
                  <span data-sd-reveal-chapter-index="">{chapter.index}</span>
                  <h3 data-slot="scroll-reveal-chapter-title" data-sd-reveal-chapter-title="">
                    {chapter.title}
                  </h3>
                </div>
                {chapter.summary ? <p data-sd-reveal-chapter-summary="">{chapter.summary}</p> : null}
              </div>
              <div
                data-slot="scroll-reveal-group"
                data-layout={chapter.layout ?? "masonry"}
                data-active={chapter.id === chapterId ? "" : undefined}
              >
                {chapter.items.map((item, index) => (
                  <div
                    key={item.id}
                    data-slot="scroll-reveal-item"
                    data-span={item.span}
                    data-tall={item.tall ? "" : undefined}
                    data-stagger={clampRevealStagger(item.stagger, index)}
                    data-effect={item.effect}
                    data-direction={item.direction}
                  >
                    <div data-slot="scroll-reveal-content">
                      <figure data-sd-reveal-plate="" data-ratio={item.ratio ?? "landscape"}>
                        <div data-sd-reveal-media="" aria-hidden="true">
                          {item.preview?.()}
                        </div>
                        <figcaption data-sd-reveal-caption="">
                          <div data-sd-reveal-caption-top="">
                            <strong>{item.title}</strong>
                            {item.category ? <span>{item.category}</span> : null}
                          </div>
                          {item.note ? <p data-sd-reveal-note="">{item.note}</p> : null}
                          {item.meta?.length ? (
                            <dl data-sd-reveal-meta="">
                              {item.meta.map((entry) => (
                                <div key={entry.label}>
                                  <dt>{entry.label}</dt>
                                  <dd>{entry.value}</dd>
                                </div>
                              ))}
                            </dl>
                          ) : null}
                        </figcaption>
                      </figure>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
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
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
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
