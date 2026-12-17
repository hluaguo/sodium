import { createEffect, createSignal, onSettled } from "solid-js"
import { Slider } from "@/components/ui/slider"
import { Button } from "@/components/ui/button"
import { observeMotion } from "@/lib/sodium-ambient-motion"
import { Replay, SceneTitle, Setting, Stage, tapControls, useReplay, type DemoProps } from "../stage"
import { clamp, ease } from "./art"
import { studio } from "./room"
import { useRain } from "./rain"
import { limits, readWindow, shareWindow, sleepModes, windowPrompt, windowState, type Sleep } from "./state"
import "./window.css"

function RainScene(props: { open: number; awake: boolean }) {
  let canvas!: HTMLCanvasElement
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  let draw: ReturnType<typeof studio>
  let position = 0,
    awake = false,
    wake = 0,
    wind = 0,
    elapsed = 0

  function paint(dt: number) {
    const still = reduced.matches
    wake = still ? Number(awake) : clamp(wake + (awake ? 2.85 : -1.77) * dt)
    wind = still ? position : wind + (position - wind) * (1 - Math.exp(-dt * 4.6))
    draw(position, still ? 0 : elapsed, ease(wake), wind)
  }
  createEffect(
    () => [props.open, props.awake] as const,
    ([value, alive]) => {
      position = value / 100
      awake = alive
      if (!draw) {
        draw = studio(canvas.getContext("2d", { alpha: false })!)
        wind = position
        wake = Number(awake)
      }
      paint(0)
    },
  )
  onSettled(() => {
    let frame = 0,
      last = 0,
      visible = false
    function tick(now: number) {
      if (now - last >= 1000 / 32) {
        const dt = last ? Math.min(0.1, (now - last) / 1000) : 0
        elapsed += dt
        last = now
        paint(dt)
      }
      frame = requestAnimationFrame(tick)
    }
    function refresh() {
      cancelAnimationFrame(frame)
      last = 0
      if (!visible) return
      if (reduced.matches) paint(0)
      else frame = requestAnimationFrame(tick)
    }
    const unobserve = observeMotion(canvas, (active) => {
      visible = active
      refresh()
    })
    reduced.addEventListener("change", refresh)
    return () => {
      cancelAnimationFrame(frame)
      reduced.removeEventListener("change", refresh)
      unobserve()
    }
  })
  return <canvas ref={canvas} width="360" height="480" aria-hidden="true" />
}

export default function RainWindow(props: DemoProps) {
  const [state, setState] = createSignal(readWindow(new URLSearchParams(location.search)))
  const [path, setPath] = createSignal<number | null>(null)
  const thresholds = () => limits[state().mode]
  const replay = useReplay()
  const rain = useRain(() => state().open / 100)
  createEffect(
    () => state().open,
    (open) => rain.update(open / 100),
  )

  function move(value: number) {
    const open = Math.round(value)
    setState((prev) => (open === prev.open ? prev : windowState(open, prev.mode, prev.awake)))
  }
  function stop() {
    replay.stop()
    setPath(null)
  }
  function play(from: number) {
    props.onPlay?.()
    void rain.listen()
    setPath(from)
    replay.play(from, 70, 950, move)
  }
  function adjust(mode: Sleep) {
    props.onAdjust?.()
    setState((prev) => windowState(prev.open, mode, prev.awake))
    const from = path()
    if (from !== null) play(from)
  }
  function reset() {
    stop()
    rain.reset()
    setState(windowState(70, "Original", false))
  }
  function interact() {
    stop()
    props.onPlay?.()
    void rain.listen()
  }

  return (
    <Stage
      {...props}
      question="Will the cat wake up at 70%?"
      hint="Drag the brass handle or try both ways of getting there."
      reset={reset}
      query={() => shareWindow(state())}
      prompt={() => windowPrompt(state())}
      art={
        <div class="rain-window">
          <RainScene open={state().open} awake={state().awake} />
          <SceneTitle title="Rain Window">
            {rain.failed() ? "Audio unavailable" : rain.sound() ? "Slide to adjust" : "Drag to listen"}
          </SceneTitle>
          <div class="rain-window-track">
            <div
              class="rain-handle"
              onPointerDown={interact}
              onKeyDown={(e) => {
                if (/^(Arrow|Page|Home|End)/.test(e.key)) interact()
              }}
            >
              <Slider
                aria-label="Window opening"
                min={0}
                max={100}
                step={1}
                largeStep={10}
                value={state().open}
                thumbLabels={["Window opening"]}
                format={(v) => v + "%"}
                onValueChange={(v) => {
                  stop()
                  props.onPlay?.()
                  move(Number(v))
                }}
              />
            </div>
            <div class="rain-meter" ref={tapControls} style={{ left: state().open + "%" }}>
              <Button
                variant="ghost"
                aria-label={rain.sound() ? "Mute rain" : "Play rain"}
                onClick={() => {
                  props.onPlay?.()
                  rain.toggle()
                }}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M2 8h4.4l5.1-4.5a.7.7 0 011.1.6v15.8a.7.7 0 01-1.1.6L6.4 16H2a.8.8 0 01-.8-.8V8.8A.8.8 0 012 8" />
                  <path
                    d={
                      !rain.sound()
                        ? "M16.5 9.2l5.6 5.6m0-5.6-5.6 5.6"
                        : state().open > 55
                          ? "M16 8a6 6 0 010 8M19 5a10 10 0 010 14"
                          : "M16 8a6 6 0 010 8"
                    }
                    stroke="currentColor"
                    stroke-width="1.5"
                    fill="none"
                    stroke-linecap="round"
                  />
                </svg>
                <span aria-hidden="true">{state().open}%</span>
              </Button>
            </div>
          </div>
        </div>
      }
    >
      <div class="play-paths">
        <Replay label="0% → 70%" active={path() === 0} play={() => play(0)} />
        <Replay label="100% → 70%" active={path() === 100} play={() => play(100)} />
      </div>
      <div class="play-status">
        <span role="status">{state().awake ? "Cat awake" : "Cat asleep"}</span>
        <output aria-live="off">{state().open}% open</output>
      </div>
      <Setting label="Sleep depth" options={sleepModes} value={state().mode} change={adjust}>
        The cat wakes at {thresholds().wake}% and sleeps at {thresholds().sleep}%. In between, it remembers which
        threshold you crossed last.
      </Setting>
    </Stage>
  )
}
