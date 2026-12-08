import type { JSX } from "@solidjs/web"
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/solid/segmented-control"
import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js"
import { Button } from "./button"
import {
  formatSceneCounter,
  formatSceneNumber,
  orderedScenePlanes,
  resolveSceneIndex,
  sceneState,
  sceneTimelineName,
  sceneTimelineScope,
  scrollSceneArtwork,
  trackScrollScene,
  type ScrollSceneArtwork,
  type ScrollSceneArtworkKind,
  type ScrollSceneChangeDetails,
  type ScrollSceneChangeReason,
  type ScrollSceneDepth,
  type ScrollSceneMeta,
  type ScrollScenePlane,
  type ScrollSceneShape,
  type ScrollSceneStepBase,
  type ScrollSceneTone,
  type ScrollSceneTracker,
} from "@/lib/sodium-scroll-scene"
import "./scroll-scene.css"

export { scrollSceneArtwork }
export type {
  ScrollSceneArtwork,
  ScrollSceneArtworkKind,
  ScrollSceneChangeDetails,
  ScrollSceneChangeReason,
  ScrollSceneDepth,
  ScrollSceneMeta,
  ScrollScenePlane,
  ScrollSceneShape,
  ScrollSceneTone,
}

export type ScrollSceneStep = ScrollSceneStepBase & {
  /** Custom stage artwork for this step, rendered on a single plane in place of `artwork`. */
  art?: () => JSX.Element
}

export type ScrollSceneProps = {
  steps: ScrollSceneStep[]
  /** Accessible name of the scrolling narrative. Defaults to `"Scroll scene"`. */
  label?: string
  /** Chapter to scroll to. Changing it scrolls there; reading position is still reported through `onValueChange`. */
  value?: string
  /** Chapter to start on. Defaults to the first step. */
  defaultValue?: string
  /** Called when the chapter on the focus line changes, by scrolling or by navigation. */
  onValueChange?: (id: string, details: ScrollSceneChangeDetails) => void
  /** `"layered"` (default) separates artwork planes in 3D; `"flat"` only crossfades. */
  depth?: ScrollSceneDepth
  /** Height of the bounded scroll area, as a CSS length. Defaults to `--sd-scroll-scene-height` (`32rem`). */
  height?: string
  /** Show the chapter control and previous/next buttons. Defaults to `true`. */
  showNavigation?: boolean
}

function SceneShape(props: { shape: ScrollSceneShape }) {
  return (
    <>
      {props.shape.type === "rect" ? (
        <rect
          x={props.shape.x}
          y={props.shape.y}
          width={props.shape.width}
          height={props.shape.height}
          rx={props.shape.radius ?? 0}
          data-tone={props.shape.tone}
        />
      ) : props.shape.type === "circle" ? (
        <circle cx={props.shape.cx} cy={props.shape.cy} r={props.shape.r} data-tone={props.shape.tone} />
      ) : props.shape.type === "line" ? (
        <line
          x1={props.shape.x1}
          y1={props.shape.y1}
          x2={props.shape.x2}
          y2={props.shape.y2}
          data-tone={props.shape.tone}
        />
      ) : (
        <path d={props.shape.d} data-tone={props.shape.tone} />
      )}
    </>
  )
}

function ScenePlanes(props: { artwork: ScrollSceneArtwork }) {
  return (
    <For each={orderedScenePlanes(props.artwork)}>
      {(plane) => (
        <svg
          data-sd-scene-plane=""
          viewBox={props.artwork.viewBox}
          preserveAspectRatio="xMidYMid meet"
          fill="none"
          style={{ "--_depth": String(plane.depth) }}
        >
          <For each={plane.shapes}>{(shape) => <SceneShape shape={shape} />}</For>
        </svg>
      )}
    </For>
  )
}

/**
 * A contained scroll narrative: a sticky stage of layered artwork beside steps
 * you actually scroll. Each step owns a CSS view timeline that drives its
 * scene's transform and opacity, so motion stays on the compositor and tracks
 * the reader exactly; without scroll timelines, or with reduced motion, scenes
 * switch by state with a short fade. Chapters stay reachable by keyboard,
 * buttons and the agent bridge.
 */
export function ScrollScene(props: ScrollSceneProps) {
  const [active, setActive] = createSignal<number | undefined>(undefined)
  let scroller!: HTMLDivElement
  let stage!: HTMLDivElement
  let tracker: ScrollSceneTracker | undefined

  const initialIndex = () => resolveSceneIndex(props.steps, props.value ?? props.defaultValue)
  const activeIndex = createMemo(() => Math.min(active() ?? initialIndex(), Math.max(props.steps.length - 1, 0)))
  const activeStep = createMemo(() => props.steps[activeIndex()])
  const count = () => props.steps.length

  const report = (index: number, reason: ScrollSceneChangeReason) => {
    setActive(index)
    const step = props.steps[index]
    if (step) props.onValueChange?.(step.id, { reason })
  }

  onSettled(() => {
    const start = initialIndex()
    setActive(start)
    tracker = trackScrollScene(scroller, stage, report, start)
    return () => tracker?.destroy()
  })

  createEffect(
    () => props.value,
    (value) => {
      if (value === undefined || !tracker) return
      const index = resolveSceneIndex(props.steps, value)
      if (index !== activeIndex()) tracker.goTo(index)
    },
  )

  const goTo = (index: number) => tracker?.goTo(index)
  const handleChapter = (id: string | null) => {
    if (id === null) return
    const index = props.steps.findIndex((step) => step.id === id)
    if (index >= 0) goTo(index)
  }

  return (
    <div
      data-slot="scroll-scene"
      data-sodium-block=""
      data-depth={props.depth ?? "layered"}
      style={{
        "--sd-scene-scope": sceneTimelineScope(count()),
        "--sd-scene-count": String(count()),
        "--sd-scene-active": String(activeIndex()),
        ...(props.height ? { "--sd-scroll-scene-height": props.height } : {}),
      }}
    >
      <div data-sd-scene-bar="">
        <div data-sd-scene-index="">
          <span data-sd-scene-counter="">{formatSceneCounter(activeIndex(), count())}</span>
          <span data-sd-scene-current="">{activeStep()?.title}</span>
        </div>
        <Show when={props.showNavigation ?? true}>
          <div data-sd-scene-nav="">
            <SegmentedControl
              aria-label="Chapters"
              data-sd-scene-chapters=""
              value={activeStep()?.id ?? null}
              onValueChange={handleChapter}
            >
              <SegmentedControlIndicator />
              <For each={props.steps}>
                {(step, index) => (
                  <SegmentedControlItem value={step.id} aria-label={step.title}>
                    {formatSceneNumber(index(), count())}
                  </SegmentedControlItem>
                )}
              </For>
            </SegmentedControl>
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous chapter"
              disabled={activeIndex() <= 0}
              onClick={() => goTo(activeIndex() - 1)}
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
                <path d="M3.5 10 8 5.5l4.5 4.5" />
              </svg>
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next chapter"
              disabled={activeIndex() >= count() - 1}
              onClick={() => goTo(activeIndex() + 1)}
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
                <path d="M3.5 6 8 10.5 12.5 6" />
              </svg>
            </Button>
          </div>
        </Show>
      </div>

      <div data-sd-scene-progress="" aria-hidden="true">
        <span />
      </div>

      <div
        data-sd-scene-scroller=""
        ref={scroller}
        role="region"
        aria-label={props.label ?? "Scroll scene"}
        tabindex="0"
      >
        <div data-sd-scene-stage="" ref={stage} aria-hidden="true">
          <div data-sd-scene-space="">
            <For each={props.steps}>
              {(step, index) => (
                <div
                  data-sd-scene=""
                  data-state={sceneState(index(), activeIndex())}
                  style={{ "--_tl": sceneTimelineName(index()) }}
                >
                  <Show
                    when={step.art}
                    fallback={<Show when={step.artwork}>{(artwork) => <ScenePlanes artwork={artwork()} />}</Show>}
                  >
                    <div data-sd-scene-plane="" style={{ "--_depth": "0" }}>
                      {step.art?.()}
                    </div>
                  </Show>
                </div>
              )}
            </For>
          </div>
        </div>

        <ol data-sd-scene-steps="">
          <For each={props.steps}>
            {(step, index) => (
              <li
                data-sd-scene-step=""
                data-active={index() === activeIndex() ? "" : undefined}
                aria-current={index() === activeIndex() ? "step" : undefined}
                style={{ "--_tl": sceneTimelineName(index()) }}
              >
                <div data-sd-scene-copy="">
                  <span data-sd-scene-number="">{formatSceneNumber(index(), count())}</span>
                  <h3 data-sd-scene-title="">{step.title}</h3>
                  <Show when={step.body}>
                    <p data-sd-scene-body="">{step.body}</p>
                  </Show>
                  <Show when={step.meta?.length}>
                    <dl data-sd-scene-meta="">
                      <For each={step.meta}>
                        {(entry) => (
                          <div>
                            <dt>{entry.label}</dt>
                            <dd>{entry.value}</dd>
                          </div>
                        )}
                      </For>
                    </dl>
                  </Show>
                </div>
              </li>
            )}
          </For>
        </ol>
      </div>
    </div>
  )
}
