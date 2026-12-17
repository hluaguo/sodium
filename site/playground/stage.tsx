import type { JSX } from "@solidjs/web"
import { For, onSettled } from "solid-js"
import { Button } from "@/components/ui/button"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import "./stage.css"

export type Moment = {
  query: () => URLSearchParams
  prompt: () => string
}

export type DemoProps = {
  tools?: (moment: Moment) => JSX.Element
  onPlay?: () => void
  onAdjust?: () => void
}

export function Stage(
  props: DemoProps &
    Moment & {
      art: JSX.Element
      question: string
      hint: string
      reset: () => void
      children: JSX.Element
    },
) {
  return (
    <div class="play-workspace">
      <div class="play-art" data-sodium-block>
        {props.art}
      </div>
      <div class="play-panel">
        <div class="play-intro">
          <h2>{props.question}</h2>
          <Button variant="ghost" size="sm" onClick={props.reset}>
            Reset
          </Button>
        </div>
        <p>{props.hint}</p>
        {props.children}
        {props.tools?.(props)}
      </div>
    </div>
  )
}

export function SceneTitle(props: { title: string; children: JSX.Element }) {
  return (
    <header class="play-title">
      <h1>
        <img src="/brand/sodium-mark-dark.svg" alt="" />
        {props.title}
      </h1>
      <span role="status">{props.children}</span>
    </header>
  )
}

export function Setting<T extends string>(props: {
  label: string
  options: readonly T[]
  value: T
  change: (value: T) => void
  children: JSX.Element
}) {
  return (
    <div class="play-setting">
      <strong>{props.label}</strong>
      <SegmentedControl<T>
        aria-label={props.label}
        value={props.value}
        onValueChange={(next) => {
          if (next && next !== props.value) props.change(next)
        }}
      >
        <For each={props.options}>
          {(option) => <SegmentedControlItem value={option}>{option}</SegmentedControlItem>}
        </For>
      </SegmentedControl>
      <p>{props.children}</p>
    </div>
  )
}

export function Replay(props: { label: string; active: boolean; play: () => void }) {
  return (
    <Button variant="outline" aria-pressed={props.active ? "true" : "false"} onClick={props.play}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M5 3.5v9l7.5-4.5z" fill="currentColor" />
      </svg>
      {props.label}
    </Button>
  )
}

export function tapControls(row: HTMLDivElement) {
  let start: Touch | undefined
  row.addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : undefined
    },
    { passive: true },
  )
  row.addEventListener("touchcancel", () => {
    start = undefined
  })
  row.addEventListener(
    "touchend",
    (e) => {
      const from = start
      start = undefined
      const to = e.changedTouches[0]
      if (!from || !to || from.identifier !== to.identifier || !e.cancelable || e.defaultPrevented || e.touches.length)
        return
      const button = e.target instanceof Element ? e.target.closest("button") : null
      if (!button || button.disabled || Math.hypot(to.clientX - from.clientX, to.clientY - from.clientY) > 10) return
      if (!button.contains(document.elementFromPoint(to.clientX, to.clientY))) return
      e.preventDefault()
      button.click()
    },
    { passive: false },
  )
}

export function useReplay() {
  let frame = 0
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const stop = () => {
    cancelAnimationFrame(frame)
    frame = 0
  }
  onSettled(() => stop)
  function play(from: number, to: number, duration: number, move: (value: number) => void, finish?: () => void) {
    stop()
    const start = performance.now()
    move(from)
    const advance = (now: number) => {
      const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - start - 400) / duration))
      move(from + (to - from) * t * t * (3 - 2 * t))
      if (t < 1) frame = requestAnimationFrame(advance)
      else {
        frame = 0
        finish?.()
      }
    }
    frame = requestAnimationFrame(advance)
  }
  return { play, stop }
}
