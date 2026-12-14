"use client"
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { bezierProgress } from "@/lib/sodium-cubic-bezier"
import {
  comparisonDuration,
  comparisonFrames,
  comparisonTracks,
  frameTime,
  scenes,
  speeds,
  type MotionComparisonProps,
  type MotionScene,
  type MotionSpeed,
} from "@/lib/sodium-motion-comparison"
import { Button } from "./button"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import { Slider } from "./slider"
import "./motion-comparison.css"

export type { MotionTrack, MotionComparisonProps, MotionScene, MotionSpeed } from "@/lib/sodium-motion-comparison"

export function MotionComparison(props: MotionComparisonProps) {
  const [scene, setScene] = useState<MotionScene>(props.defaultScene ?? "trace")
  const [speed, setSpeed] = useState<MotionSpeed>(props.defaultSpeed ?? "0.5")
  const [time, setTime] = useState(() => frameTime(props.defaultTime))
  const playhead = useRef(time)
  const [cue, setCue] = useState({ playing: false })
  const duration = comparisonDuration(props.duration)
  const tracks = useMemo(() => comparisonTracks(props.tracks), [props.tracks])
  const ids = JSON.stringify(tracks.map((track) => track.id))
  const surface = useRef<HTMLDivElement>(null)
  const seek = (start: number, playing = false) => {
    playhead.current = start
    setCue({ playing })
    setTime(start)
    props.onTimeChange?.(start)
  }
  const report = (value: number) => {
    playhead.current = value
    setTime(value)
    props.onTimeChange?.(value)
    if (value >= 1) setCue({ playing: false })
  }
  useLayoutEffect(
    () => comparisonFrames(surface.current, playhead.current, cue.playing ? duration / Number(speed) : 0, report),
    [cue, scene, ids, speed, duration],
  )
  const toggle = () => (cue.playing ? seek(time) : seek(time >= 1 ? 0 : time, true))

  return (
    <section
      data-slot="motion-comparison"
      data-sodium-block=""
      aria-label={props.label ?? "Motion comparison"}
      data-playing={cue.playing ? "" : undefined}
    >
      {!tracks.length && <span data-sd-compare-empty="">No curves to compare</span>}
      {tracks.length > 0 && (
        <>
          <header data-slot="motion-comparison-controls">
            <SegmentedControl<MotionScene>
              aria-label="Preview scene"
              size="sm"
              value={scene}
              onValueChange={(value) => {
                if (value) {
                  setScene(value)
                  props.onSceneChange?.(value)
                }
              }}
            >
              {scenes.map((choice) => (
                <SegmentedControlItem key={choice.value} value={choice.value}>
                  {choice.label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <SegmentedControl<MotionSpeed>
              aria-label="Playback speed"
              size="sm"
              value={speed}
              onValueChange={(value) => {
                if (value) {
                  setSpeed(value)
                  props.onSpeedChange?.(value)
                }
              }}
            >
              {speeds.map((choice) => (
                <SegmentedControlItem key={choice.value} value={choice.value}>
                  {choice.label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </header>
          <div
            data-sd-compare-tracks=""
            ref={surface}
            data-scene={scene}
            style={{ "--sd-duration-compare": duration + "ms" } as CSSProperties}
          >
            {tracks.map((track) => (
              <div
                key={track.id}
                data-slot="motion-comparison-track"
                style={{ "--curve": track.easing } as CSSProperties}
              >
                <div data-sd-compare-info="">
                  <strong>{track.label}</strong>
                  <span>{Math.round(bezierProgress(track.curve, time) * 100)}%</span>
                </div>
                <div data-sd-compare-stage="" aria-hidden="true" dir="ltr">
                  {scene === "trace" && (
                    <div data-sd-compare-trace="">
                      {track.samples.map((progress, i) => (
                        <span
                          key={i}
                          data-sd-trace-sample=""
                          style={{ transform: "translateX(" + progress * 100 + "%)" }}
                        />
                      ))}
                      <span data-sd-compare-move="" data-sd-trace-head="">
                        <span>
                          <svg
                            viewBox="0 0 20 20"
                            fill="none"
                            stroke="currentColor"
                            width="20"
                            height="20"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M4 10h12m-5-5 5 5-5 5" />
                          </svg>
                        </span>
                      </span>
                    </div>
                  )}
                  {scene === "switch" && (
                    <div data-sd-compare-switch="">
                      <span data-sd-compare-move="" data-sd-switch-fill="" />
                      <span data-sd-compare-move="" data-sd-switch-dot="" />
                    </div>
                  )}
                  {scene === "fan" && (
                    <div data-sd-compare-fan="">
                      {[-3, -2, -1, 0, 1, 2, 3].map((leaf, i) => (
                        <span
                          key={i}
                          data-sd-compare-move=""
                          data-sd-compare-leaf=""
                          style={{ "--angle": leaf * 18 + "deg" } as CSSProperties}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <footer data-sd-compare-foot="">
            <Button size="icon" aria-label={cue.playing ? "Pause preview" : "Play preview"} onClick={toggle}>
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor">
                <path d={cue.playing ? "M3 2h4v12H3zM9 2h4v12H9z" : "M4 2l10 6-10 6z"} />
              </svg>
            </Button>
            <Button size="icon" variant="ghost" aria-label="Replay preview" onClick={() => seek(0, true)}>
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                stroke="currentColor"
                fill="none"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 6a5.5 5.5 0 1 1 0 4M3 2v4h4" />
              </svg>
            </Button>
            <Slider
              aria-label="Preview time"
              thumbLabels={["Preview time"]}
              min={0}
              max={100}
              step={1}
              largeStep={10}
              format={(value) => Math.round((value / 100) * duration) + " ms"}
              value={Math.round(time * 100)}
              onValueChange={(value) => seek(Number(value) / 100)}
            />
            <span data-sd-compare-time="">{Math.round(time * duration)} ms</span>
          </footer>
          <p data-sd-compare-reduced="">Reduced motion is on. Playback uses a fade.</p>
        </>
      )}
    </section>
  )
}
