import { createSignal, onSettled } from "solid-js"
import { Button } from "@/components/ui/button"
import { FuseUndoButton } from "@/components/ui/fuse-undo-button"
import { readOption } from "../settings"
import { Setting, Stage, tapControls, type DemoProps } from "../stage"
import { abs, clamp, ease, H, max, min, PH, W } from "./paint"
import { scene } from "./scene"
import { motor, preload, type Cue } from "./sound"
import "./shredder.css"

type Phase = "ready" | "drag" | "return" | "armed" | "reviving" | "done"
const durations = ["3s", "5s", "8s"] as const
const threshold = 0.38
const end = 1.87
const time = () => performance.now() / 1000

function feed(from: number, elapsed: number) {
  if (from >= 1) return min(end, from + elapsed)
  const span = max(0.13, 1.12 * (1 - from) + 0.092)
  if (elapsed >= span) return min(end, 1 + elapsed - span)
  const fraction = elapsed / span
  const distance = fraction < 0.12 ? fraction ** 2 / 0.2256 : (fraction - 0.06) / 0.94
  return from + (1 - from) * distance
}

function rewind(from: number, elapsed: number, released: boolean) {
  const lead = max(0, from - 1) / 1.26
  if (elapsed < lead) return from - elapsed * 1.26
  const span = released ? 0.17 + from * 0.65 : 0.22 + min(from, 1) * 1.07
  return min(from, 1) * (1 - ease((elapsed - lead) / span))
}

function volume(state: Phase, position: number, speed: number) {
  if (state === "ready" || state === "done") return 0
  if (state === "armed") return position < 1 ? 0.98 : 0
  if (state === "reviving" && position > 1) return 0.59
  return clamp(abs(speed) * 1.55) * 0.78
}

export default function PaperShredder(props: DemoProps) {
  const params = new URLSearchParams(location.search)
  const initial = params.get("state") === "done" ? "done" : "ready"
  const [stage, setStage] = createSignal<Phase>(initial)
  const [duration, setDuration] = createSignal(readOption(params, "undo", durations, "5s"))
  const [muted, setMuted] = createSignal(params.get("muted") === "1")
  const [key, resetKey] = createSignal(0)
  const [remaining, setRemaining] = createSignal(0)
  const reduce = matchMedia("(prefers-reduced-motion: reduce)")
  let root!: HTMLDivElement, canvas!: HTMLCanvasElement, handle!: HTMLButtonElement
  let paint: ReturnType<typeof scene> | undefined
  let focusNext: HTMLButtonElement | null = null
  let audio: AudioContext | undefined, player: ReturnType<typeof motor> | undefined
  let pointer: { id: number; x: number; y: number; t: number } | null = null
  let state: Phase = initial,
    p = initial === "done" ? end : 0,
    speed = 0,
    lean = 0,
    lift = 0,
    entered = false,
    from = 0,
    then = 0,
    frame = 0,
    previous = 0,
    alive = true,
    replaying = false,
    cut = false,
    ding = false
  const [amount, setAmount] = createSignal(p)
  const [armedTime, setArmedTime] = createSignal("5s")
  const seconds = () => Number.parseInt(stage() === "armed" ? armedTime() : duration(), 10)
  const trigger = () => root.querySelector<HTMLButtonElement>("[data-slot=fuse-undo-button-trigger]")!

  function active(next: Phase) {
    state = next
    setStage(next)
    then = time()
    from = p
  }
  function enable(quiet = muted()) {
    if (quiet) return
    try {
      if (!audio) {
        audio = new AudioContext()
        player = motor(audio)
      }
      if (audio.state !== "running") void audio.resume()
    } catch {
      setMuted(true)
    }
  }
  function hit(cue: Cue) {
    if (!muted()) player?.hit(cue)
  }
  function toggleSound() {
    props.onAdjust?.()
    const next = !muted()
    setMuted(next)
    if (!next) enable(false)
    player?.mute(next)
    schedule()
  }
  function schedule() {
    if (frame || !alive || document.hidden) return
    frame = requestAnimationFrame(() => {
      frame = 0
      focusNext?.focus({ preventScroll: true })
      focusNext = null
      tick()
    })
  }
  function tick(redraw = false) {
    const t = time(),
      dt = min(0.06, max(0, t - previous)),
      was = p,
      u = max(0, t - then),
      quiet = reduce.matches
    previous = t
    if (state === "armed") {
      setRemaining(max(0, Math.ceil(seconds() - u)))
      if (!redraw && p === end && speed === 0) {
        schedule()
        return
      }
      p = quiet ? end : feed(from, u)
      if (p >= 1 && !cut) {
        hit("stop")
        cut = true
      }
      if (p >= 1.54 && !ding) {
        hit("bell")
        ding = true
      }
    } else if (state === "return" || state === "reviving") {
      p = quiet ? 0 : rewind(from, u, state === "return")
      if (p <= 0.0001) {
        if (from > 0.095) hit("stop")
        p = 0
        active("ready")
      }
    }
    if (state !== "drag") {
      speed = dt && abs(was - p) > 0.00001 ? (p - was) / dt : 0
      lean *= Math.exp(-dt * 14)
    } else if (pointer && t - pointer.t > 0.031) speed *= Math.exp(-dt * 25)
    const target = !quiet && (pointer || entered) ? 1 : 0
    lift += (target - lift) * (1 - Math.exp(-dt * 17))
    if (abs(lean) < 0.001) lean = 0
    const reversing = state === "reviving" || state === "return" || speed < 0
    player?.power(quiet ? 0 : volume(state, p, speed), reversing)
    setAmount(p)
    paint?.(p, t, quiet ? 0 : speed, quiet ? 0 : lean, lift, state)
    if (
      state === "armed" ||
      state === "reviving" ||
      state === "return" ||
      (state === "drag" && abs(speed) > 0.001) ||
      (!pointer && abs(lean) > 0.001) ||
      abs(lift - target) > 0.01
    )
      schedule()
  }
  function arm() {
    if (!replaying) {
      props.onPlay?.()
      enable()
    }
    pointer = null
    entered = false
    setArmedTime(duration())
    setRemaining(Number.parseInt(duration(), 10))
    active("armed")
    cut = false
    ding = false
    hit("click")
    schedule()
  }
  function restore() {
    if (state === "reviving" || state === "ready") return
    props.onPlay?.()
    pointer = null
    active("reviving")
    enable()
    hit("reverse")
    schedule()
  }
  function committed() {
    if (document.activeElement === trigger()) focusNext = root.querySelector<HTMLButtonElement>(".shred-again")
    active("done")
    p = end
    speed = 0
    player?.power(0, false)
    schedule()
  }
  function restart() {
    focusNext = trigger()
    resetKey((i) => i + 1)
    restore()
  }
  function reset() {
    pointer = null
    focusNext = null
    entered = false
    p = speed = lean = lift = 0
    active("ready")
    player?.power(0, false)
    setDuration("5s")
    resetKey((i) => i + 1)
    schedule()
  }
  function dragStart(e: PointerEvent) {
    if (state !== "ready" || pointer || !e.isPrimary || e.button !== 0) return
    props.onPlay?.()
    enable()
    e.preventDefault()
    handle.setPointerCapture(e.pointerId)
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, t: time() }
    active("drag")
    hit("grip")
    schedule()
  }
  function drag(e: PointerEvent) {
    if (!pointer || e.pointerId !== pointer.id) return
    const factor = W / root.getBoundingClientRect().width
    const now = time()
    const val = min(0.78, max(0, ((e.clientY - pointer.y) * factor) / PH))
    speed = max(-1.6, min(1.6, (val - p) / max(1 / 90, now - pointer.t)))
    p = val
    lean = max(-1, min(1, ((e.clientX - pointer.x) * factor) / 54))
    pointer.t = now
    schedule()
  }
  function cancel() {
    pointer = null
    entered = false
    hit("release")
    active("return")
    schedule()
  }
  function release(e: PointerEvent) {
    if (!pointer || e.pointerId !== pointer.id) return
    if (e.type !== "pointerup" || p < threshold) return cancel()
    pointer = null
    trigger().click()
  }
  function keys(e: KeyboardEvent) {
    if (e.key !== "Escape" || e.defaultPrevented || e.isComposing || document.querySelector("dialog:modal")) return
    if (pointer) cancel()
    else if (state === "armed") {
      e.preventDefault()
      trigger().click()
    }
  }
  function wake() {
    if (document.hidden) player?.power(0, false)
    else schedule()
  }
  onSettled(() => {
    void document.fonts.ready.then(() => {
      if (!alive) return
      const scale = min(2.5, max(1.5, (devicePixelRatio * root.clientWidth) / W))
      canvas.width = Math.round(W * scale)
      canvas.height = Math.round(H * scale)
      paint = scene(canvas.getContext("2d", { alpha: false })!, scale)
      preload()
      previous = time()
      tick(true)
      if (params.get("state") === "armed" && state === "ready" && !then) {
        replaying = true
        trigger().click()
        replaying = false
      }
    })
    window.addEventListener("keydown", keys)
    document.addEventListener("visibilitychange", wake)
    reduce.addEventListener("change", wake)
    return () => {
      alive = false
      cancelAnimationFrame(frame)
      window.removeEventListener("keydown", keys)
      document.removeEventListener("visibilitychange", wake)
      reduce.removeEventListener("change", wake)
      void audio?.close()
    }
  })

  function shareState(): "armed" | "done" | "ready" {
    return stage() === "armed" ? "armed" : stage() === "done" ? "done" : "ready"
  }
  function prompt() {
    const start = {
      ready: "Start with the intact invitation resting in the slot.",
      armed: "Replay the shred on opening and give the viewer the full undo window.",
      done: "Open on the +60 min receipt with Again available.",
    }
    return [
      "Build a playful desktop paper shredder around Sodium Fuse Undo Button in Solid 2. Use a fictional Monday sync from 09:00 to 10:00 and keep it disconnected from real calendars.",
      "Draw a sleepy orange face on a perforated ivory ticket. Let a finger or pointer feed it into a brushed metal slot and pull it back. On release at 38% or more, or a press of Shred, cut the same ticket into 18 curling strips and show +60 min.",
      `Give Undo and Escape ${duration()} to reverse the motion and reassemble the strips. After the countdown, offer Again. Keep keyboard controls and honor reduced motion.`,
      `Synthesize paper, motor and bell sounds with Web Audio. Start with sound ${muted() ? "muted" : "enabled after the first gesture"} and include a mute button.`,
      start[shareState()],
      "Use Agent Bridge to prepare the starting state. With Sodium MCP, drag the invite past the threshold and back, then shred it and cancel before the fuse expires.",
    ].join(" ")
  }
  function status() {
    switch (stage()) {
      case "ready":
        return "Monday sync"
      case "drag":
        return amount() >= threshold ? "Release to shred" : "Release to keep"
      case "armed":
        return "Undo or press Esc"
      case "done":
        return "Meeting cancelled"
      default:
        return "Restoring invite"
    }
  }
  return (
    <Stage
      {...props}
      question="Want your Monday morning back?"
      hint="Drag the invite down. Release at 38% or more to shred it, or pull it back to keep the meeting."
      reset={reset}
      query={() => new URLSearchParams({ undo: duration(), state: shareState(), muted: muted() ? "1" : "0" })}
      prompt={prompt}
      art={
        <div ref={root} class="paper-shredder" data-phase={stage()}>
          <canvas ref={canvas} width={W} height={H} aria-hidden="true" />
          <header class="play-title">
            <h1>Paper Shredder</h1>
            <div ref={tapControls}>
              <Button
                variant="ghost"
                size="icon"
                class="shred-mute"
                aria-label={muted() ? "Enable sound" : "Mute sound"}
                onClick={toggleSound}
              >
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path d="M2 9H6L12 4V20L6 15H2Z" fill="currentColor" />
                  <path
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    d={muted() ? "M16 9L22 15M22 9L16 15" : "M15.5 8.5Q19 12 15.5 15.5M18.5 5Q25 12 18.5 19"}
                  />
                </svg>
              </Button>
            </div>
          </header>
          <button
            ref={handle}
            type="button"
            class="shred-invite"
            aria-label="Shred Monday sync"
            aria-disabled={stage() !== "ready" && stage() !== "drag" ? "true" : "false"}
            tabindex={stage() === "ready" ? 0 : -1}
            onPointerDown={dragStart}
            onPointerMove={drag}
            onPointerUp={release}
            onPointerCancel={release}
            onLostPointerCapture={release}
            onPointerEnter={() => {
              entered = true
              schedule()
            }}
            onPointerLeave={() => {
              entered = false
              schedule()
            }}
            onClick={(e) => {
              if (e.detail !== 0 || state !== "ready") return
              trigger().focus({ preventScroll: true })
              trigger().click()
            }}
          />
          <div class="shred-control" ref={tapControls}>
            <FuseUndoButton
              label="Shred"
              undoLabel="Undo"
              committedLabel="Done"
              disabled={stage() === "done"}
              duration={seconds() * 1000}
              resetKey={key()}
              onArm={arm}
              onCommit={committed}
              onReset={restore}
            />
            <Button class="shred-again" variant="ghost" onClick={restart}>
              Again
            </Button>
          </div>
          <div class="shred-receipt" aria-hidden="true" style={{ opacity: String(ease((amount() - 1) / 0.19)) }}>
            <div>Meeting cancelled</div>
            <b>+60 min</b>
          </div>
          <div class="shred-instruction" style={{ opacity: String(1 - ease(amount() / 0.27)) }} aria-hidden="true">
            <svg viewBox="0 0 24 28" width="24" height="28">
              <path
                d="M4.5 7 12 14.5 19.5 7M4.5 14 12 21.5 19.5 14"
                fill="none"
                stroke="currentColor"
                stroke-width="2.1"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <span>Drag down to cancel</span>
          </div>
        </div>
      }
    >
      <div class="play-status">
        <span role="status">{status()}</span>
        <output aria-live="off">
          {stage() === "armed"
            ? remaining() + "s left"
            : stage() === "done"
              ? "+60 min"
              : stage() === "drag"
                ? Math.floor(amount() * 100) + "%"
                : "09:00 – 10:00"}
        </output>
      </div>
      <Setting
        label="Undo time"
        options={durations}
        value={duration()}
        change={(next) => {
          props.onAdjust?.()
          setDuration(next)
        }}
      >
        {stage() === "armed" && armedTime() !== duration()
          ? `The current timer stays at ${armedTime()}. The next invite will give you ${duration()} to undo.`
          : "Undo or Esc pulls all 18 strips back together. Once the timer runs out, choose Again for a fresh invite."}
      </Setting>
    </Stage>
  )
}
