import { createChange, definePrimitive } from "@ui-sdk/core"
import { observeMotion } from "./sodium-ambient-motion"

export type AsciiCranesOptions = {
  count?: number
  speed?: number
  direction?: "mixed" | "left" | "right"
  cellSize?: number
  paused?: boolean
  defaultPaused?: boolean
  onPausedChange?: (paused: boolean) => void
}

const flock = [
  { x: 0.29, y: 0.22, portrait: 0.17, size: 0.207, rate: 0.052, phase: 0.1 },
  { x: 0.7, y: 0.81, portrait: 0.83, size: 0.2, rate: 0.037, phase: 3.4 },
  { x: 0.13, y: 0.68, portrait: 0.745, size: 0.148, rate: 0.042, phase: 1.1 },
  { x: 0.87, y: 0.345, portrait: 0.245, size: 0.148, rate: 0.045, phase: 4.1 },
  { x: 0.57, y: 0.135, portrait: 0.1, size: 0.105, rate: 0.033, phase: 5.7 },
  { x: 0.32, y: 0.87, portrait: 0.92, size: 0.103, rate: 0.03, phase: 2.6 },
]

type Point = readonly [number, number]
function crane(
  ctx: CanvasRenderingContext2D,
  x: number,
  centerY: number,
  size: number,
  direction: number,
  time: number,
  index: number,
) {
  const { phase } = flock[index]!
  const drift = time * 0.68 + phase
  const beat = time * (2.65 + 0.13 * index) + phase
  const y = centerY + size * (0.07 * Math.sin(drift) + 0.16 * Math.sin(beat))
  const yaw = 0.37 + 0.13 * Math.sin(drift)
  const elevation = 0.64 + 0.11 * Math.sin(0.6 * drift)
  const tilt = 0.11 * Math.cos(drift) + 0.035 * Math.sin(beat)
  const sinYaw = Math.sin(yaw)
  const cosYaw = Math.cos(yaw)
  const sinElevation = Math.sin(elevation)
  const cosElevation = Math.cos(elevation)
  const cosTilt = Math.cos(tilt)
  const sinTilt = Math.sin(tilt)
  const project = (forward: number, up: number, across = 0): Point => {
    const u = forward * cosYaw - across * sinYaw
    const v = (forward * sinYaw + across * cosYaw) * sinElevation - up * cosElevation
    return [x + direction * size * (u * cosTilt + v * sinTilt), y + size * (v * cosTilt - u * sinTilt)]
  }
  const face = (shade: number, a: Point, b: Point, c: Point) => {
    ctx.globalAlpha = shade * (1 - index * 0.065)
    ctx.beginPath()
    ctx.moveTo(a[0], a[1])
    ctx.lineTo(b[0], b[1])
    ctx.lineTo(c[0], c[1])
    ctx.closePath()
    ctx.fill()
  }
  const breast = project(0.16, -0.28)
  const keel = project(-0.17, -0.26)
  const back = project(-0.035, 0.29)
  const tail = project(-1.15, 0.36)
  const crown = project(0.74, 0.76)
  const chin = project(0.79, 0.58)
  const beak = project(1.06, 0.35)
  const shoulder = project(0.32, 0.045)
  const rump = project(-0.39, 0.03)

  const wing = (side: number) => {
    const angle = 0.04 + 0.34 * Math.sin(beat) + 0.06 * side * Math.cos(drift)
    const tip = project(-0.17, 1.1 * Math.sin(angle), side * (0.12 + 1.1 * Math.cos(angle)))
    const root = project(-0.13, -0.015, side * 0.17)
    const leading = project(0.31, 0.02, side * 0.105)
    const trailing = project(-0.46, 0.04, side * 0.105)
    const light = 0.12 * side * Math.sin(angle)
    face(0.84, rump, shoulder, root)
    face(0.43, rump, trailing, root)
    face(0.94, root, leading, shoulder)
    face(0.42 + light, trailing, root, tip)
    face(0.84 - light, root, leading, tip)
  }

  wing(-1)
  face(0.8, tail, rump, keel)
  face(0.43, tail, project(-0.23, 0.14), keel)
  face(0.93, shoulder, crown, breast)
  face(0.58, breast, crown, chin)
  face(0.96, crown, beak, chin)
  face(0.5, rump, back, shoulder)
  face(0.76, rump, keel, shoulder)
  face(0.98, shoulder, keel, breast)
  face(0.76, back, project(-0.1, 0.02, 0.17), shoulder)
  wing(1)
}

function paper(ctx: CanvasRenderingContext2D, pitch: number, ink: string) {
  const tile = ctx.canvas.ownerDocument.createElement("canvas")
  const letters = tile.getContext("2d")
  if (!letters) return null
  tile.width = tile.height = pitch * 24
  letters.fillStyle = ink
  letters.textAlign = "center"
  letters.textBaseline = "middle"
  letters.font = "bold " + pitch + "px monospace"
  let seed = 41
  const symbols = "0123456789/#%+*="
  for (let y = 0; y < tile.height; y += pitch) {
    for (let x = 0; x < tile.width; x += pitch) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      letters.globalCompositeOperation = "source-over"
      letters.globalAlpha = 0.7 + (seed >>> 24) / 850
      letters.fillRect(x, y, pitch - 0.7, pitch - 0.7)
      letters.globalCompositeOperation = "destination-out"
      letters.globalAlpha = 0.83
      letters.fillText(symbols[seed >>> 28]!, x + pitch * 0.45, y + pitch * 0.54)
    }
  }
  return ctx.createPattern(tile, "repeat")
}

function bounded(value: number | undefined, fallback: number, min: number, max: number) {
  return value !== undefined && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback
}

function sky(canvas: HTMLCanvasElement, options: () => AsciiCranesOptions) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  let time = 0
  let pitch = 1
  let ink = ""
  let texture: CanvasPattern | null = null
  const positions = flock.map((bird) => bird.x)
  const draw = (seconds = 0) => {
    const { width, height } = canvas
    if (!width || !height) return
    const { count, direction, speed } = options()
    const delta = seconds * bounded(speed, 1, 0.1, 3)
    time += delta
    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = ink
    for (let i = 0; i < 96; i++) {
      const x = (i * 0.618 + time * 0.021) % 1
      const y = (i * 0.413 + 0.024 * Math.sin(i + time * 0.4)) % 1
      ctx.globalAlpha = 0.1 + 0.08 * Math.sin(i * 17 + time)
      ctx.fillRect(x * width, y * height, pitch * (0.35 + (i % 4) * 0.32), pitch * 0.18)
    }
    ctx.fillStyle = texture ?? ink
    const portrait = Math.max(0, Math.min(1, (1.36 - width / height) * 1.6))
    for (let i = Math.round(bounded(count, 4, 1, flock.length)) - 1; i >= 0; i--) {
      const bird = flock[i]!
      const sign = direction === "left" || (direction !== "right" && i % 2 === 1) ? -1 : 1
      const size = Math.min(width * 0.83, height) * bird.size
      const progress = (positions[i]! + delta * bird.rate * sign + 1) % 1
      positions[i] = progress
      const x = progress * width
      const y = (bird.y + (bird.portrait - bird.y) * portrait) * height
      crane(ctx, x, y, size, sign, time, i)
      if (x < 1.25 * size || x > width - 1.25 * size) {
        crane(ctx, x + (x < width / 2 ? width : -width), y, size, sign, time, i)
      }
    }
  }
  const resize = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const ratio = Math.min(2, 2400 / Math.max(1, w, h))
    const nextPitch = Math.max(3, Math.round(bounded(options().cellSize, Math.min(w, h) / 95, 3, 14) * ratio))
    const color = getComputedStyle(canvas).color
    if (pitch !== nextPitch || color !== ink) {
      pitch = nextPitch
      ink = color
      texture = paper(ctx, pitch, ink)
    }
    if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio)
    if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio)
    draw()
  }
  return { draw, resize }
}

export const asciiCranesPrimitive = definePrimitive({
  name: "ascii-cranes",
  options: {
    count: "number",
    speed: "number",
    cellSize: "number",
    direction: "string",
    paused: "boolean",
    defaultPaused: "boolean",
    onPausedChange: "callback",
  },
  controlled: ["paused"],
  state: (options: AsciiCranesOptions) => ({ paused: options.paused ?? options.defaultPaused ?? false }),
  sync: (options) => (options.paused === undefined ? {} : { paused: options.paused }),
  api: (context) => {
    const change = createChange(context)
    return {
      pause: () => change("paused", true, { reason: "pause" }),
      play: () => change("paused", false, { reason: "play" }),
      mount(canvas: HTMLCanvasElement) {
        const scene = sky(canvas, context.options)
        if (!scene) return
        const root = canvas.parentElement!
        const reduced = matchMedia("(prefers-reduced-motion: reduce)")
        const dark = matchMedia("(prefers-color-scheme: dark)")
        let visible = false
        let frame = 0
        let last = 0
        const tick = (now: number) => {
          if (now - last >= 1000 / 30 - 1) {
            scene.draw(Math.min((now - last) / 1000, 0.1))
            last = now
          }
          frame = requestAnimationFrame(tick)
        }
        const playback = () => {
          cancelAnimationFrame(frame)
          if (visible && !reduced.matches && !context.store.get().paused) {
            last = performance.now()
            frame = requestAnimationFrame(tick)
          }
        }
        const stopObserving = observeMotion(root, (active) => {
          visible = active
          playback()
        })
        const resize = new ResizeObserver(scene.resize)
        resize.observe(canvas)
        const theme = new MutationObserver(scene.resize)
        for (const el of [root, canvas.ownerDocument.documentElement]) {
          theme.observe(el, { attributes: true, attributeFilter: ["data-theme", "style", "class"] })
        }
        const unsubscribe = context.store.subscribe(playback)
        context.onOptions(scene.resize)
        reduced.addEventListener("change", playback)
        dark.addEventListener("change", scene.resize)
        return () => {
          stopObserving()
          unsubscribe()
          cancelAnimationFrame(frame)
          resize.disconnect()
          theme.disconnect()
          reduced.removeEventListener("change", playback)
          dark.removeEventListener("change", scene.resize)
        }
      },
    }
  },
  agent: { actions: ["pause", "play"] },
  slots: (slot) => ({
    root: slot<{}, { paused: boolean }>({
      role: "group",
      state: (state) => ({ paused: state.paused }),
      attrs: (state) => ({ "data-paused": state.paused ? "" : undefined }),
    }),
    canvas: slot({ bind: (el, { api }) => api.mount(el as HTMLCanvasElement) }),
    playback: slot({ press: ({ api, store }) => (store.get().paused ? api.play() : api.pause()) }),
  }),
})
