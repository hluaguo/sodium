"use client"
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/react/segmented-control"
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
  art?: () => ReactNode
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

function SceneShape({ shape }: { shape: ScrollSceneShape }) {
  switch (shape.type) {
    case "rect":
      return (
        <rect
          x={shape.x}
          y={shape.y}
          width={shape.width}
          height={shape.height}
          rx={shape.radius ?? 0}
          data-tone={shape.tone}
        />
      )
    case "circle":
      return <circle cx={shape.cx} cy={shape.cy} r={shape.r} data-tone={shape.tone} />
    case "line":
      return <line x1={shape.x1} y1={shape.y1} x2={shape.x2} y2={shape.y2} data-tone={shape.tone} />
    default:
      return <path d={shape.d} data-tone={shape.tone} />
  }
}

function ScenePlanes({ artwork }: { artwork: ScrollSceneArtwork }) {
  return orderedScenePlanes(artwork).map((plane, index) => (
    <svg
      key={index}
      data-sd-scene-plane=""
      viewBox={artwork.viewBox}
      preserveAspectRatio="xMidYMid meet"
      fill="none"
      style={{ "--_depth": String(plane.depth) } as CSSProperties}
    >
      {plane.shapes.map((shape, shapeIndex) => (
        <SceneShape key={shapeIndex} shape={shape} />
      ))}
    </svg>
  ))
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
  const scrollerRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const trackerRef = useRef<ScrollSceneTracker | undefined>(undefined)
  const [active, setActive] = useState(() => resolveSceneIndex(props.steps, props.value ?? props.defaultValue))
  const activeRef = useRef(active)
  const propsRef = useRef(props)
  propsRef.current = props

  const count = props.steps.length
  const activeIndex = Math.min(active, Math.max(count - 1, 0))
  const activeStep = props.steps[activeIndex]
  activeRef.current = activeIndex

  useEffect(() => {
    const report = (index: number, reason: ScrollSceneChangeReason) => {
      activeRef.current = index
      setActive(index)
      const step = propsRef.current.steps[index]
      if (step) propsRef.current.onValueChange?.(step.id, { reason })
    }
    const tracker = trackScrollScene(scrollerRef.current!, stageRef.current!, report, activeRef.current)
    trackerRef.current = tracker
    return () => {
      tracker.destroy()
      trackerRef.current = undefined
    }
  }, [])

  useEffect(() => {
    if (props.value === undefined || !trackerRef.current) return
    const index = resolveSceneIndex(propsRef.current.steps, props.value)
    if (index !== activeRef.current) trackerRef.current.goTo(index)
  }, [props.value])

  const goTo = (index: number) => trackerRef.current?.goTo(index)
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
      style={
        {
          "--sd-scene-scope": sceneTimelineScope(count),
          "--sd-scene-count": String(count),
          "--sd-scene-active": String(activeIndex),
          ...(props.height ? { "--sd-scroll-scene-height": props.height } : {}),
        } as CSSProperties
      }
    >
      <div data-sd-scene-bar="">
        <div data-sd-scene-index="">
          <span data-sd-scene-counter="">{formatSceneCounter(activeIndex, count)}</span>
          <span data-sd-scene-current="">{activeStep?.title}</span>
        </div>
        {(props.showNavigation ?? true) && (
          <div data-sd-scene-nav="">
            <SegmentedControl
              aria-label="Chapters"
              data-sd-scene-chapters=""
              value={activeStep?.id ?? null}
              onValueChange={handleChapter}
            >
              <SegmentedControlIndicator />
              {props.steps.map((step, index) => (
                <SegmentedControlItem key={step.id} value={step.id} aria-label={step.title}>
                  {formatSceneNumber(index, count)}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous chapter"
              disabled={activeIndex <= 0}
              onClick={() => goTo(activeIndex - 1)}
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
                <path d="M3.5 10 8 5.5l4.5 4.5" />
              </svg>
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next chapter"
              disabled={activeIndex >= count - 1}
              onClick={() => goTo(activeIndex + 1)}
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
                <path d="M3.5 6 8 10.5 12.5 6" />
              </svg>
            </Button>
          </div>
        )}
      </div>

      <div data-sd-scene-progress="" aria-hidden="true">
        <span />
      </div>

      <div
        data-sd-scene-scroller=""
        ref={scrollerRef}
        role="region"
        aria-label={props.label ?? "Scroll scene"}
        tabIndex={0}
      >
        <div data-sd-scene-stage="" ref={stageRef} aria-hidden="true">
          <div data-sd-scene-space="">
            {props.steps.map((step, index) => (
              <div
                key={step.id}
                data-sd-scene=""
                data-state={sceneState(index, activeIndex)}
                style={{ "--_tl": sceneTimelineName(index) } as CSSProperties}
              >
                {step.art ? (
                  <div data-sd-scene-plane="" style={{ "--_depth": "0" } as CSSProperties}>
                    {step.art()}
                  </div>
                ) : step.artwork ? (
                  <ScenePlanes artwork={step.artwork} />
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <ol data-sd-scene-steps="">
          {props.steps.map((step, index) => (
            <li
              key={step.id}
              data-sd-scene-step=""
              data-active={index === activeIndex ? "" : undefined}
              aria-current={index === activeIndex ? "step" : undefined}
              style={{ "--_tl": sceneTimelineName(index) } as CSSProperties}
            >
              <div data-sd-scene-copy="">
                <span data-sd-scene-number="">{formatSceneNumber(index, count)}</span>
                <h3 data-sd-scene-title="">{step.title}</h3>
                {step.body ? <p data-sd-scene-body="">{step.body}</p> : null}
                {step.meta?.length ? (
                  <dl data-sd-scene-meta="">
                    {step.meta.map((entry) => (
                      <div key={entry.label}>
                        <dt>{entry.label}</dt>
                        <dd>{entry.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
