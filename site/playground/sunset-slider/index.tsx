import { createEffect, createSignal, onSettled } from "solid-js"
import { Slider } from "@/components/ui/slider"
import { Button } from "@/components/ui/button"
import { Replay, SceneTitle, Setting, Stage, tapControls, useReplay, type DemoProps } from "../stage"
import { readOption, readPosition } from "../settings"
import { paint, sunY } from "./coast"
import music from "./last-light.mp3"
import "./player.css"

const paths = ["Direct", "Arc", "Steep"] as const
const powers = { Direct: 1, Arc: 2, Steep: 4 }
const max = 60
const elapsed = (v: number) =>
  String(Math.floor(v / 60)).padStart(2, "0") + ":" + String(Math.floor(v % 60)).padStart(2, "0")
const skipBack = "M4 12a8 8 0 1 0 2-5.3M3 3v5h5"
const skipAhead = "M20 12a8 8 0 1 1-2-5.3M21 3v5h-5"
function Ten(props: { forward?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={props.forward ? skipAhead : skipBack} />
      <text x="12" y="15.3" font-size="8.5" font-weight="620" text-anchor="middle" stroke="none" fill="currentColor">
        10
      </text>
    </svg>
  )
}

export default function SunsetSlider(props: DemoProps) {
  let audio!: HTMLAudioElement
  let sea!: HTMLCanvasElement
  const params = new URLSearchParams(location.search)
  const initial = readPosition(params, "time", max, 30)
  const [time, setTime] = createSignal(initial)
  const [path, setPath] = createSignal(readOption(params, "path", paths, "Arc"))
  const [playing, setPlaying] = createSignal(false)
  const [failed, setFailed] = createSignal(false)
  const [direction, setDirection] = createSignal<number | null>(null)
  const position = () => time() / max
  const seconds = () => Math.round(time() * 10) / 10
  const power = () => powers[path()]
  const replay = useReplay()
  let frame = 0,
    previewing = false

  function sync() {
    if (audio.paused) return
    const t = audio.currentTime
    if (!previewing && Math.abs(t - time()) > 0.032) setTime(Math.min(max, t))
    frame = requestAnimationFrame(sync)
  }
  function seek(t: number) {
    previewing = false
    const sec = Math.min(max, Math.max(0, t))
    audio.currentTime = sec
    setTime(sec)
  }
  function stop() {
    replay.stop()
    setDirection(null)
  }
  function takeOver() {
    props.onPlay?.()
    if (direction() !== null) {
      stop()
      seek(time())
    }
  }
  function skip(delta: number) {
    takeOver()
    seek(time() + delta)
  }
  function toggle() {
    takeOver()
    if (!audio.paused) {
      audio.pause()
      return
    }
    if (audio.ended || time() >= max) seek(0)
    setFailed(false)
    void audio.play().catch((e) => {
      if (e.name !== "AbortError") setFailed(true)
    })
  }
  function play(from: number) {
    props.onPlay?.()
    audio.pause()
    setDirection(from)
    replay.play(
      from,
      max - from,
      4000,
      (t) => setTime(t),
      () => {
        seek(max - from)
        setDirection(null)
      },
    )
  }
  function reset() {
    stop()
    audio.pause()
    setFailed(false)
    setPath("Arc")
    seek(30)
  }
  onSettled(() => {
    audio.currentTime = initial
    return () => {
      cancelAnimationFrame(frame)
      audio.pause()
    }
  })
  createEffect(
    () => [position(), power()] as const,
    ([p, exponent]) => {
      paint(sea.getContext("2d", { alpha: false })!, p, exponent)
    },
  )
  function prompt() {
    return [
      "Make a one-minute music player with Sodium Slider. Draw a pixel-art coastline, moving train, sailboat and sunset. Use the sun as the thumb.",
      `Start paused at ${seconds()} seconds. For progress p from 0 to 1, set the sun's descent to 0.23p + 0.77p^${power()} (${path().toLowerCase()} path). Keep the ticks and touch target on that curve.`,
      "Preview the whole scene while dragging, seek the audio on release and keep the previous playback state. Include ten-second skips, keyboard scrubbing and reduced motion.",
      "With Agent Bridge set the track to 30 seconds. Use Sodium MCP to drag the sun to 50 seconds and back to 15. Check the handle, train and audio stay in sync.",
    ].join(" ")
  }

  return (
    <Stage
      {...props}
      question="Can you rewind a sunset?"
      hint="Drag the sun along the dotted line, or watch the full minute in four seconds."
      reset={reset}
      query={() => new URLSearchParams({ time: String(seconds()), path: path().toLowerCase() })}
      prompt={prompt}
      art={
        <div class="sunset-player">
          <canvas width="360" height="450" ref={sea} aria-hidden="true" />
          <SceneTitle title="Sunset Slider">{failed() ? "Audio unavailable" : "Drag the sun"}</SceneTitle>
          <div
            class="sunset-track"
            onPointerDown={takeOver}
            style={{
              "--sun-y": ((sunY(position(), power()) - 80) / 190) * 100 + "%",
              "--progress": position() * 100 + "%",
            }}
          >
            <Slider
              aria-label="Track position"
              thumbLabels={["Sun"]}
              min={0}
              max={max}
              step={0.1}
              largeStep={5}
              value={time()}
              format={elapsed}
              onValueChange={(value, details) => {
                takeOver()
                if (!audio.paused && (details.reason === "drag" || details.reason === "track-press")) {
                  previewing = true
                  setTime(Number(value))
                } else seek(Number(value))
              }}
              onValueCommit={(value) => {
                if (previewing) seek(Number(value))
              }}
            />
            <span class="sunset-tip" aria-hidden="true">
              {elapsed(time())}
            </span>
          </div>
          <audio
            ref={audio}
            src={music}
            preload="metadata"
            onPlay={() => {
              setPlaying(true)
              cancelAnimationFrame(frame)
              sync()
            }}
            onPause={() => {
              cancelAnimationFrame(frame)
              setPlaying(false)
            }}
            onEnded={() => setTime(max)}
          />
          <div class="sunset-controls">
            <div class="sunset-song">
              <strong>Last Light</strong>
              <span>{elapsed(time())} / 01:00</span>
            </div>
            <div class="sunset-transport" ref={tapControls}>
              <Button variant="ghost" size="icon" aria-label="Back 10 seconds" onClick={() => skip(-10)}>
                <Ten />
              </Button>
              <Button size="icon" aria-label={playing() ? "Pause" : "Play"} onClick={toggle}>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path
                    d={
                      playing()
                        ? "M5 4h5v16H5zM14 4h5v16h-5z"
                        : "M6 3.8Q6 2.3 7.4 3.1L21 11Q22.5 12 21 13L7.4 20.9Q6 21.7 6 20.2Z"
                    }
                  />
                </svg>
              </Button>
              <Button variant="ghost" size="icon" aria-label="Forward 10 seconds" onClick={() => skip(10)}>
                <Ten forward />
              </Button>
            </div>
          </div>
        </div>
      }
    >
      <div class="play-paths">
        <Replay label="Sunset" active={direction() === 0} play={() => play(0)} />
        <Replay label="Rewind" active={direction() === max} play={() => play(max)} />
      </div>
      <Setting
        label="Sun path"
        options={paths}
        value={path()}
        change={(next) => {
          props.onAdjust?.()
          setPath(next)
        }}
      >
        {path() === "Direct"
          ? "The sun drops at a steady rate."
          : path() === "Arc"
            ? "The sun falls faster as it nears the horizon."
            : "The sun hangs high, then drops sharply at the end."}{" "}
        The train keeps the same pace on every path.
      </Setting>
    </Stage>
  )
}
