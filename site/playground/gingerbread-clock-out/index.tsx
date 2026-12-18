import { createSignal, onSettled } from "solid-js"
import { Button } from "@/components/ui/button"
import { observeMotion } from "@/lib/sodium-ambient-motion"
import { readOption } from "../settings"
import { Setting, Stage, tapControls, type DemoProps } from "../stage"
import { H, W } from "./draw.ts"
import { Chase, closeTo } from "./motion.ts"
import { studio } from "./scene.ts"
import { sounds } from "./sound.ts"
import "./clock-out.css"

const escapes = ["0", "1", "2", "3"] as const
const starts = { chase: Infinity, caught: 0, message: -0.5, snack: -1.7, done: -5 }
const labels = {
  ready: "Catch me to clock out",
  running: "Try again",
  cornered: "Now!",
  caught: "",
  message: "",
  snack: "",
  done: "Play again",
}
const status = {
  ready: "Time to clock out",
  running: "Got away!",
  cornered: "Press Clock out",
  caught: "Caught!",
  message: "Santa says “One quick change…”",
  snack: "Eating Santa’s message",
  done: "Off duty. Play again.",
}

export default function GingerbreadClockOut(props: DemoProps) {
  const params = new URLSearchParams(location.search)
  const initial = readOption(params, "escapes", escapes, "2")
  const media = matchMedia("(prefers-reduced-motion: reduce)")
  const chase = new Chase(media.matches, Number(initial))
  chase.slips = Number(readOption(params, "dodges", escapes.slice(0, chase.limit + 1), "0"))
  chase.caught = starts[readOption(params, "state", ["chase", "caught", "message", "snack", "done"] as const, "chase")]
  const [limit, setLimit] = createSignal(initial)
  const [dodges, setDodges] = createSignal(chase.slips)
  let current = chase.phase(0)
  const [phase, setPhase] = createSignal(current)
  const [muted, setMuted] = createSignal(params.get("muted") === "1")
  const [reduced, setReduced] = createSignal(media.matches)
  let root!: HTMLDivElement
  let canvas!: HTMLCanvasElement
  let draw: ReturnType<typeof studio> | undefined
  let audio: AudioContext | undefined
  let sfx: ReturnType<typeof sounds> | undefined
  let frame = 0,
    origin = 0,
    previous = -1,
    visible = false

  function enableSound() {
    if (muted()) return
    try {
      if (!audio) {
        audio = new AudioContext()
        sfx = sounds(audio)
      }
      if (audio.state !== "running") void audio.resume()
    } catch {
      setMuted(true)
    }
  }
  chase.cue = (cue) => {
    if (!muted()) sfx?.play(cue)
  }
  function toggleSound() {
    props.onAdjust?.()
    const off = !muted()
    setMuted(off)
    sfx?.mute(off)
    if (!off) enableSound()
  }

  const time = () => (draw ? (performance.now() - origin) / 1000 : 0)
  function paint(t: number) {
    chase.step(t)
    draw?.(chase, t)
    const next = chase.phase(t)
    if (next !== current) {
      current = next
      setPhase(next)
    }
    previous = t
  }
  function schedule() {
    if (draw && visible && !frame) frame = requestAnimationFrame(tick)
  }
  function tick() {
    frame = 0
    const t = time()
    const elapsed = t - chase.caught
    const moving = t - chase.launch < 0.74 || (elapsed >= 0 && elapsed < 4.1)
    if (t - previous > (moving ? 0.014 : 0.033)) paint(t)
    if (!chase.quiet || (elapsed >= 0 && current !== "done")) schedule()
  }
  function refresh() {
    chase.quiet = media.matches
    setReduced(media.matches)
    paint(time())
    schedule()
  }
  function reset(next: (typeof escapes)[number]) {
    chase.reset(Number(next))
    setLimit(next)
    setDodges(0)
    refresh()
  }
  function local(e: MouseEvent) {
    const box = canvas.getBoundingClientRect()
    return [((e.clientX - box.left) * W) / box.width, ((e.clientY - box.top) * H) / box.height]
  }
  function interact(t: number) {
    props.onPlay?.()
    setDodges(chase.slips)
    paint(t)
    schedule()
  }
  function move(e: PointerEvent) {
    if (!draw || e.pointerType === "touch" || e.buttons || !e.isPrimary) return
    const t = time()
    const [x, y] = local(e)
    if (chase.track(t, x, y)) interact(t)
    root.toggleAttribute("data-pointing", closeTo(chase.pose(t), x, y, 20))
  }
  function click(e: MouseEvent) {
    enableSound()
    const t = time()
    const [x, y] = local(e)
    if (chase.click(t, x, y, e.detail === 0)) interact(t)
  }
  onSettled(() => {
    let alive = true
    function start() {
      if (!alive) return
      const scale = Math.min(2.5, Math.max(1.45, (devicePixelRatio * root.clientWidth) / W))
      canvas.width = Math.round(W * scale)
      canvas.height = Math.round(H * scale)
      draw = studio(canvas.getContext("2d", { alpha: false })!, scale)
      origin = performance.now()
      refresh()
    }
    void Promise.allSettled(
      ['860 34px "Archivo Variable"', '700 24px "Geist Variable"', '690 18px "Geist Mono Variable"'].map((font) =>
        document.fonts.load(font),
      ),
    ).then(start)
    const unobserve = observeMotion(root, (active) => {
      visible = active
      if (active && draw) refresh()
      else {
        cancelAnimationFrame(frame)
        frame = 0
      }
    })
    media.addEventListener("change", refresh)
    return () => {
      alive = false
      cancelAnimationFrame(frame)
      unobserve()
      media.removeEventListener("change", refresh)
      void audio?.close()
    }
  })

  function shareState() {
    const state = phase()
    return state === "ready" || state === "running" || state === "cornered" ? "chase" : state
  }
  function progress() {
    if (phase() !== "ready" && phase() !== "running") return "6:00 PM"
    const remaining = Number(limit()) - dodges()
    return remaining === 1 ? "1 escape left" : remaining + " escapes left"
  }
  function query() {
    return new URLSearchParams({
      escapes: limit(),
      dodges: String(dodges()),
      state: shareState(),
      muted: muted() ? "1" : "0",
    })
  }
  function prompt() {
    const start = {
      chase: dodges() ? `Resume after ${dodges()} of ${limit()} escapes.` : "Start with the cookie in the center.",
      caught: "Start as the player catches the button.",
      message: "Open with Santa’s message arriving.",
      snack: "Open just as the gingerbread man takes the first bite.",
      done: "Open on Off duty with Play again available.",
    }
    return [
      "Make a Christmas clock-out interaction in Solid 2 with Sodium Button. At 6 PM, an iced gingerbread man in a Santa hat holds a glossy green Clock out key over a deep red tablecloth.",
      limit() === "0"
        ? "Keep the button within reach on the first try."
        : `Make the cookie dodge an approaching pointer or a tap ${limit()} ${limit() === "1" ? "time" : "times"}. Leave a few crumbs on landing. Let the next click or tap catch it.`,
      "Once caught, show a fictional message from Santa saying “One quick change…”. Have the cookie eat it in three crunchy bites, flip the key to Off duty, and offer Play again.",
      "Keep keyboard focus on one stationary Sodium Button. Enter, Space and the Agent Bridge press action should skip the chase. Honor reduced motion with a stationary button and a still message.",
      `Synthesize hops, bells and crunches with Web Audio. Start ${muted() ? "muted" : "with sound enabled after the first gesture"} and include a mute control.`,
      start[shareState()],
      "Use Sodium MCP to follow the button, press it and check that Play again resets the scene.",
    ].join(" ")
  }
  return (
    <Stage
      {...props}
      question="Can you catch your Clock out button?"
      hint={
        reduced() || limit() === "0"
          ? "Click or tap the green button to clock out. Enter and Space work too."
          : "Chase the green button and click when it stops. On a phone, tap it after each jump. Enter or Space skips the chase."
      }
      reset={() => reset("2")}
      query={query}
      prompt={prompt}
      art={
        <div ref={root} class="gingerbread" data-phase={phase()}>
          <Button
            class="gingerbread-field"
            aria-label={phase() === "done" ? "Play again" : "Clock out"}
            onPointerMove={move}
            onPointerDown={enableSound}
            onClick={click}
          >
            <canvas ref={canvas} width={W} height={H} aria-hidden="true" />
          </Button>
          <header class="play-title">
            <h1>Gingerbread Clock Out</h1>
            <div ref={tapControls}>
              <Button
                class="gingerbread-sound"
                variant="ghost"
                size="icon"
                aria-label={muted() ? "Enable sound" : "Mute sound"}
                onClick={toggleSound}
              >
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M2 9H6L12 4V20L6 15H2Z" fill="currentColor" />
                  <path
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    d={muted() ? "M16 9L22 15M22 9L16 15" : "M15.5 8.5Q19 12 15.5 15.5M18.5 5Q25 12 18.5 19"}
                  />
                </svg>
              </Button>
            </div>
          </header>
          <span class="gingerbread-hint" aria-hidden="true">
            {phase() === "cornered" && (reduced() || limit() === "0") ? "Tap to clock out" : labels[phase()]}
          </span>
        </div>
      }
    >
      <div class="play-status">
        <span role="status">{status[phase()]}</span>
        <output aria-live="off">{progress()}</output>
      </div>
      <Setting
        label="Escapes"
        options={escapes}
        value={limit()}
        change={(next) => {
          props.onAdjust?.()
          reset(next)
        }}
      >
        {reduced()
          ? "Reduced motion is on. The cookie stays put so you can clock out in one press."
          : "Choose how many times the cookie jumps away. Set it to 0 to clock out on the first try."}
      </Setting>
    </Stage>
  )
}
