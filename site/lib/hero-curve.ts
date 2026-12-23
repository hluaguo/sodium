import film from "../../frames/kit/transitions/through-letter"
import { paint } from "../../frames/kit/shared/frame"
import { filmFonts } from "./film-fonts"
import type { BezierCurve } from "@/lib/sodium-cubic-bezier"
import { joinJourney } from "./journey"
import { between, clamp, createScene, fitCanvas, glide, layer, mix, settle, tokens } from "./scene"

const wideCurves: BezierCurve[] = [
  [0.7, 0, 0.3, 1],
  [0.3, 0.1, 0.62, 1.5],
  [0.36, 0, 0.66, -0.1],
  [0.2, 1.3, 0.6, -0.1],
]
const tallCurves: BezierCurve[] = [
  [0.36, 0, 0.72, 0.1],
  [0.3, 1.2, 0.62, -0.4],
  [0.3, 0.3, 0.66, -0.7],
  [0.36, 1.1, 0.8, 0.2],
]
const tour = [
  { at: 1.1, to: 1 },
  { at: 4.2, to: 3 },
  { at: 7.4, to: 1 },
]
const steps = 200
const wordTime = 0.4
const cubic = (a: number, b: number, c: number, d: number, t: number) =>
  (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d

export function createHeroCurve(options: {
  track: HTMLElement
  view: HTMLElement
  canvas: HTMLCanvasElement
  handle: HTMLElement
  edge: HTMLElement
  onCurve: (curve: BezierCurve) => void
  onProgress: (progress: number) => void
}) {
  const { track, view, canvas, handle, edge } = options
  const events = new AbortController()
  const { signal } = events
  const picture = layer(1600, 900)
  const screen = picture.getContext("2d")!
  let pen: CanvasRenderingContext2D
  let color = tokens(view, ["--hero-ground", "--hero-type", "--hero-type-sunk", "--site-signal"])
  let font = ""
  let lines: { text: string; starts: number[]; width: number }[] = []
  let gutter = 0
  let low = 0
  let rise = 0
  let letter = 0
  let presets = wideCurves
  let goal: BezierCurve = presets[0]!
  let chosen = 0
  let stop = 0
  let touched = false
  let now: [number, number, number, number] = [...presets[0]!]
  const speed = [0, 0, 0, 0]
  let progress = 0
  let ready = false
  let asked = false
  let loaded = document.readyState === "complete"
  let frame = -1
  const xs = new Float64Array(steps + 1)
  const ys = new Float64Array(steps + 1)
  const arc = new Float64Array(steps + 1)

  const journey = joinJourney(view, { area: track, pinned: true })
  const pick = (index: number) => {
    chosen = index % presets.length
    goal = presets[chosen]!
  }
  const ask = () => {
    if (asked || signal.aborted || track.clientHeight <= view.clientHeight + 1) return
    asked = true
    void Promise.all([film.prepare!(), filmFonts("swiss")])
      .then(() => {
        if (signal.aborted) return
        ready = true
        scene.wake()
      })
      .catch(() => undefined)
  }
  const trace = (width: number) => {
    const [x1, y1, x2, y2] = now
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      xs[i] = width * cubic(0, x1, x2, 1, t)
      ys[i] = low - rise * cubic(0, y1, y2, 1, t)
      arc[i] = i ? arc[i - 1]! + Math.hypot(xs[i]! - xs[i - 1]!, ys[i]! - ys[i - 1]!) : 0
    }
  }
  const lengthAt = (x: number) => {
    let i = 0
    while (i < steps - 1 && xs[i + 1]! < x) i++
    return mix(arc[i]!, arc[i + 1]!, clamp((x - xs[i]!) / Math.max(0.001, xs[i + 1]! - xs[i]!)))
  }
  const hill = (width: number, height: number, shift: number) => {
    pen.beginPath()
    pen.moveTo(-1, height + 1)
    pen.lineTo(-1, ys[0]! + shift)
    for (let i = 0; i <= steps; i++) pen.lineTo(xs[i]!, ys[i]! + shift)
    pen.lineTo(width + 1, ys[steps]! + shift)
    pen.lineTo(width + 1, height + 1)
    pen.closePath()
  }
  const write = (enter: number, width: number) => {
    const from = lengthAt(gutter)
    const room = lengthAt(width - gutter) - from
    const scale = room / Math.max(...lines.map((line) => line.width))
    const size = 100 * scale
    letter = size
    lines.forEach((line, row) => {
      const lift = (lines.length - 1 - row) * size * 0.88 + size * 0.025
      let at = 0
      line.text.split("").forEach((letter, i) => {
        if (letter === " ") return
        const half = (line.starts[i + 1]! - line.starts[i]!) / 2
        const middle = from + (line.starts[i]! + half) * scale - enter * (room + from) * (1 + row * 0.12)
        while (at < steps - 1 && arc[at + 1]! < middle) at++
        const u = (middle - arc[at]!) / Math.max(0.001, arc[at + 1]! - arc[at]!)
        pen.save()
        pen.translate(mix(xs[at]!, xs[at + 1]!, u), mix(ys[at]!, ys[at + 1]!, u) - lift)
        pen.rotate(Math.atan2(ys[at + 1]! - ys[at]!, xs[at + 1]! - xs[at]!))
        pen.scale(scale, scale)
        pen.fillText(letter, -half, 0)
        pen.restore()
      })
    })
  }
  const show = (width: number, height: number, fill: number) => {
    const scale = mix(Math.min(width / 1600, height / 900), Math.max(width / 1600, height / 900), fill)
    pen.fillStyle = film.defaults.paper
    pen.fillRect(0, 0, width, height)
    pen.drawImage(picture, (width - 1600 * scale) / 2, (height - 900 * scale) / 2, 1600 * scale, 900 * scale)
  }

  const scene = createScene(view, {
    track,
    resize({ width, height }) {
      if (loaded) ask()
      pen = fitCanvas(canvas, width, height)
      color = tokens(view, ["--hero-ground", "--hero-type", "--hero-type-sunk", "--site-signal"])
      const wide = width / height > 1.15
      gutter = Number.parseFloat(getComputedStyle(view).paddingInlineStart)
      low = Math.min(height * (wide ? 0.76 : 0.65), edge.offsetTop - (wide ? 48 : 84))
      rise = wide ? Math.min(low * 0.55, (low - 92) / 1.5) : low * 0.12
      if (presets !== (wide ? wideCurves : tallCurves)) {
        presets = wide ? wideCurves : tallCurves
        goal = presets[chosen]!
        now = [...goal]
        speed.fill(0)
      }
      const style = getComputedStyle(view)
      font = `${style.getPropertyValue("--site-title-weight")} 100px ${style.getPropertyValue("--site-font-display")}`
      pen.font = font
      pen.letterSpacing = "-5px"
      const measure = (rows: string[]) =>
        rows.map((text) => {
          const starts = Array.from({ length: text.length + 1 }, (_, i) => pen.measureText(text.slice(0, i)).width)
          return { text, starts, width: starts.at(-1)! + 5 }
        })
      lines = measure(wide ? ["Feel the motion of agents"] : ["Feel", "the motion", "of agents"])
      const tower = measure(["Feel the", "motion", "of", "agents"])
      const tall = (88 * tower.length * (width - 2 * gutter)) / Math.max(...tower.map((line) => line.width))
      if (!wide && low - tall > 104) lines = tower
    },
    draw(state, dt) {
      const { width, height, time, still } = state
      if (still && !touched) pick(1)
      while (!touched && !still && stop < tour.length && time >= tour[stop]!.at) pick(tour[stop++]!.to)
      let moving = false
      const slices = dt ? 4 : 1
      for (let i = 0; i < 4; i++) {
        if (!dt && still) now[i] = goal[i]!
        for (let k = 0; dt && k < slices; k++) {
          speed[i]! += ((goal[i]! - now[i]!) * 120 - speed[i]! * 13) * (dt / slices)
          now[i]! += speed[i]! * (dt / slices)
        }
        if (Math.abs(goal[i]! - now[i]!) > 0.0005 || Math.abs(speed[i]!) > 0.002) moving = true
        else now[i] = goal[i]!
      }
      const target = still || track.offsetHeight <= view.offsetHeight + 1 ? 0 : state.scroll
      progress = dt ? mix(progress, target, 1 - Math.exp(-dt * 14)) : target
      if (Math.abs(progress - target) < 0.0004) progress = target
      const p = progress
      const bar = height - Math.max(28, height * 0.06)
      options.onProgress(p)
      trace(width)
      const enter = still ? 0 : 1 - settle(between(time, 0.1, 1.3))
      const shift = -height * 1.02 * glide(between(p, 0, 0.44))
      pen.clearRect(0, 0, width, height)
      pen.font = font
      pen.letterSpacing = "-5px"
      const x = width * now[2]
      const y = low - rise * now[3] + shift
      const held = 1 - between(p, 0.04, 0.12)
      const pull = () => {
        pen.globalAlpha = held
        pen.strokeStyle = color["--site-signal"]
        pen.lineWidth = 2
        pen.beginPath()
        pen.moveTo(x, y)
        pen.lineTo(width, ys[steps]! + shift)
        pen.stroke()
        pen.globalAlpha = 1
      }
      if (shift > -height) {
        pull()
        pen.save()
        pen.translate(0, shift)
        pen.fillStyle = color["--hero-type"]
        write(enter, width)
        pen.restore()
      }
      hill(width, height, shift)
      pen.fillStyle = color["--hero-ground"]
      pen.fill()
      if (shift > -height) {
        pen.save()
        pen.clip()
        pull()
        pen.translate(0, shift)
        pen.fillStyle = color["--hero-type-sunk"]
        write(enter, width)
        pen.restore()
      }
      if (p > 0 && ready) {
        const at = mix(wordTime, 0.96, between(p, 0.46, 0.95))
        if (frame !== at) {
          paint(screen, film, at)
          frame = at
        }
        const second = height * mix(0.7, -1.02, glide(between(p, 0.04, 0.54)))
        pen.save()
        if (second > -height) {
          hill(width, height, second)
          pen.clip()
        }
        show(width, height, glide(between(p, 0.46, 0.62)))
        pen.restore()
        pen.globalAlpha = between(p, 0.38, 0.46)
        pen.fillStyle = "rgb(0 0 0 / 0.22)"
        pen.fillRect(gutter, bar - 1.5, width - 2 * gutter, 3)
        pen.globalAlpha = 1
      }
      const land = glide(between(p, 0.06, 0.42))
      journey.move({
        x: mix(x, gutter + (width - 2 * gutter) * between(p, 0.46, 0.95), land),
        y: mix(y, bar, land),
        width: mix(36, 28, land),
      })
      handle.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
      let near = 0
      while (near < steps && xs[near]! < x) near++
      const sunk = y > ys[near]! + shift
      let clear = x > 320 && held === 1
      for (let i = near; clear && i >= 0 && xs[i]! > x - 320; i--) {
        const gap = y - ys[i]! - shift
        clear = sunk ? gap > 32 : gap < -letter - 16
      }
      handle.dataset.on = sunk ? "ground" : "sky"
      handle.dataset.clear = String(clear)
      options.onCurve(now)
      edge.style.transform = `translateY(${shift.toFixed(1)}px)`
      return moving || progress !== target || time < 1.4 || (!touched && stop < tour.length)
    },
  })

  let grip: { x: number; y: number; moved: boolean } | undefined
  handle.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button) return
      handle.setPointerCapture(event.pointerId)
      grip = { x: event.clientX, y: event.clientY, moved: false }
    },
    { signal },
  )
  handle.addEventListener(
    "pointermove",
    (event) => {
      if (!grip) return
      if (!grip.moved && Math.hypot(event.clientX - grip.x, event.clientY - grip.y) < 5) return
      grip.moved = true
      touched = true
      const box = view.getBoundingClientRect()
      const { width } = scene.scene
      goal = [
        goal[0],
        goal[1],
        clamp((event.clientX - box.left) / width),
        clamp((low - (event.clientY - box.top)) / rise, -0.5, 1.5),
      ]
      scene.wake()
    },
    { signal },
  )
  let dragged = false
  const release = () => {
    dragged = !!grip?.moved
    grip = undefined
  }
  handle.addEventListener("pointerup", release, { signal })
  handle.addEventListener("pointercancel", release, { signal })
  if (!loaded)
    window.addEventListener(
      "load",
      () => {
        loaded = true
        ask()
      },
      { once: true, signal },
    )
  return {
    next() {
      if (dragged) {
        dragged = false
        return
      }
      touched = true
      pick(chosen + 1)
      scene.wake()
    },
    dispose() {
      journey.leave()
      events.abort()
      scene.dispose()
    },
  }
}
