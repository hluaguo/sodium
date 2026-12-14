import { createChange, definePrimitive } from "@ui-sdk/core"
import { observeMotion } from "./sodium-ambient-motion"

export type AsciiSharksOptions = {
  count?: number
  speed?: number
  species?: "mixed" | "hammerhead" | "reef"
  cellSize?: number
  paused?: boolean
  defaultPaused?: boolean
  onPausedChange?: (paused: boolean) => void
}

const paths = [
  { phase: -0.98, rate: 0.34, radius: 0.4, length: 0.6 },
  { phase: 2.36, rate: 0.29, radius: 0.39, length: 0.52 },
  { phase: 3.71, rate: 0.4, radius: 0.29, length: 0.41 },
  { phase: -0.06, rate: -0.33, radius: 0.37, length: 0.46 },
  { phase: 4.24, rate: -0.41, radius: 0.27, length: 0.34 },
  { phase: 1.72, rate: -0.28, radius: 0.32, length: 0.39 },
]

type Profile = readonly (readonly [number, number])[]
const reef: Profile = [
  [0, 0],
  [2, 2.6],
  [7, 4.5],
  [13, 5.9],
  [20, 6.6],
]
const hammer: Profile = [
  [0, 0],
  [1, 6],
  [2, 13],
  [2, 15],
  [6, 16],
  [8, 14],
  [6, 9],
  [7, 5],
  [12, 4.6],
  [20, 6],
]
const body: Profile = [
  [26, 6.6],
  [32, 6.3],
  [38, 5.8],
  [44, 5],
  [50, 4.4],
  [56, 3.9],
  [62, 3.2],
  [68, 2.7],
  [74, 2.1],
  [80, 1.8],
  [86, 1.4],
  [90, 1.3],
]
const pectoral: Profile = [
  [22, 4],
  [29, 12],
  [41, 20],
  [40, 16],
  [36, 10],
  [35, 4],
]
const pelvic: Profile = [
  [54, 2],
  [63, 7],
  [62, 3],
  [65, 1],
]
const tail: Profile = [
  [84, 0],
  [91, 3],
  [100, 9],
  [97, 4],
  [94, 1],
  [94, -1],
  [98, -6],
  [95, -5],
  [89, -2],
]
const dorsal: Profile = [
  [25, -0.4],
  [42, -3],
  [39, -0.5],
  [45, 0.5],
  [32, 0.8],
]

const hammerheadProfile = [...hammer, ...body]
const reefProfile = [...reef, ...body]

function swim(ctx: CanvasRenderingContext2D, spine: Float32Array, time: number, index: number, hammerhead: boolean) {
  const { phase, rate, radius, length } = paths[index]!
  const { width, height } = ctx.canvas
  const size = Math.min(width, height) * length
  const angle = time * rate + phase
  const drift = time * 0.51 + index * 2.3
  const rx = width * radius
  const ry = height * radius
  const dx = -rx * rate * Math.sin(angle) + width * 0.056 * Math.cos(drift)
  const dy = ry * rate * Math.cos(angle) - height * 0.048 * Math.sin(drift)
  const heading = Math.atan2(dy, dx) + Math.PI
  const bend = Math.max(-1.7, Math.min(1.7, (rate * size) / Math.max(1, Math.hypot(dx, dy))))
  const beat = time * (2.8 + index * 0.21) + index * 1.6
  let x = width * (0.5 + 0.11 * Math.sin(drift)) + rx * Math.cos(angle)
  let y = height * (0.5 + 0.095 * Math.cos(drift)) + ry * Math.sin(angle)
  for (let i = 0; i <= 100; i++) {
    const s = i / 100
    const wave = (0.075 + s * s * 1.28) * Math.sin(beat - s * 7)
    const theta = heading - bend * s + wave
    const vx = (Math.cos(theta) * size) / 100
    const vy = (Math.sin(theta) * size) / 100
    spine[4 * i] = x
    spine[4 * i + 1] = y
    spine[4 * i + 2] = -vy
    spine[4 * i + 3] = vx
    x += vx
    y += vy
  }
  const point = (along: number, across: number) => {
    const offset = along * 4
    ctx.lineTo(spine[offset]! + across * spine[offset + 2]!, spine[offset + 1]! + across * spine[offset + 3]!)
  }
  const depth = 0.8 + 0.2 * Math.cos(drift)
  const paint = (shade: number) => {
    ctx.closePath()
    const value = Math.round(shade * depth)
    ctx.fillStyle = "rgb(" + value + " " + value + " " + value + ")"
    ctx.fill()
  }
  const fin = (profile: Profile, side: number, tone: number) => {
    ctx.beginPath()
    for (const [s, width] of profile) point(s, width * side)
    paint(tone)
  }
  for (const side of [-1, 1]) {
    fin(pectoral, side, side < 0 ? 148 : 190)
    fin(pelvic, side, 165)
  }
  fin(tail, 0.76 + 0.23 * Math.sin(beat - 5), 185)
  const profile = hammerhead ? hammerheadProfile : reefProfile
  const stripe = (left: number, right: number, tone: number) => {
    ctx.beginPath()
    for (const [s, w] of profile) point(s, w * left)
    for (let i = profile.length - 1; i >= 0; i--) {
      const [s, w] = profile[i]!
      point(s, w * right)
    }
    paint(tone)
  }
  stripe(-1, 1, 144)
  stripe(-0.71, 0.91, 194)
  stripe(-0.24, 0.62, 240)
  fin(dorsal, 1, 113)
}

const symbols = "0123456789#%+=.-"
function letterTiles(atlas: CanvasRenderingContext2D, pitch: number, color: string) {
  atlas.canvas.width = pitch * symbols.length
  atlas.canvas.height = pitch
  atlas.textAlign = "center"
  atlas.textBaseline = "middle"
  atlas.font = "bold " + Math.round(pitch * 0.96) + "px monospace"
  atlas.fillStyle = color
  for (let i = 0; i < symbols.length; i++) {
    const x = pitch * i
    if (i < 12) {
      atlas.fillRect(x, 0, pitch - 0.6, pitch - 0.6)
      atlas.globalCompositeOperation = "destination-out"
      atlas.globalAlpha = 0.78
    }
    atlas.fillText(symbols[i]!, x + pitch * 0.47, pitch * 0.54)
    atlas.globalCompositeOperation = "source-over"
    atlas.globalAlpha = 1
  }
}

function bounded(value: number | undefined, fallback: number, min: number, max: number) {
  return value !== undefined && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback
}

function ocean(canvas: HTMLCanvasElement, options: () => AsciiSharksOptions) {
  const output = canvas.getContext("2d")
  const grid = canvas.ownerDocument.createElement("canvas").getContext("2d", { willReadFrequently: true })
  const atlas = canvas.ownerDocument.createElement("canvas").getContext("2d")
  if (!output || !grid || !atlas) return
  const spine = new Float32Array(101 * 4)
  let pitch = 1
  let time = 0
  let noise = new Uint8Array()
  const draw = (seconds = 0) => {
    const { width, height } = grid.canvas
    if (!width || !height) return
    const { count, species, speed } = options()
    time += seconds * bounded(speed, 1, 0.1, 3)
    grid.clearRect(0, 0, width, height)
    for (let i = Math.round(bounded(count, 4, 1, paths.length)) - 1; i >= 0; i--) {
      swim(grid, spine, time, i, species === "hammerhead" || (species !== "reef" && i % 2 === 0))
    }
    const pixels = grid.getImageData(0, 0, width, height).data
    output.clearRect(0, 0, canvas.width, canvas.height)
    for (let i = 0; i < noise.length; i++) {
      const alpha = pixels[i * 4 + 3]!
      const grain = noise[i]!
      if (!alpha && grain > 12) continue
      const x = i % width
      const y = Math.floor(i / width)
      const current = !alpha ? Math.sin(x * 0.12 + y * 0.19 - time) * Math.cos(x * 0.052 - y * 0.17 + time * 0.42) : 0
      if (!alpha && current < 0.54) continue
      const tone = (pixels[i * 4]! * alpha) / 65025
      const letter = !alpha ? 14 + (grain % 2) : tone > 0.38 ? grain % 12 : 12 + (grain % 3)
      output.globalAlpha = alpha ? Math.min(1, tone * (0.56 + grain / 390) + 0.12) : (current - 0.54) * 1.3
      output.drawImage(atlas.canvas, letter * pitch, 0, pitch, pitch, x * pitch, y * pitch, pitch, pitch)
    }
  }
  const resize = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const ratio = Math.min(Math.max(1.5, devicePixelRatio || 1), 2, 2400 / Math.max(1, w, h))
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    pitch = Math.max(3, Math.round(bounded(options().cellSize, Math.min(w, h) / 95, 3, 14) * ratio))
    grid.canvas.width = Math.ceil(canvas.width / pitch)
    grid.canvas.height = Math.ceil(canvas.height / pitch)
    noise = new Uint8Array(grid.canvas.width * grid.canvas.height)
    let seed = 123
    for (let i = 0; i < noise.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      noise[i] = seed >>> 24
    }
    letterTiles(atlas, pitch, getComputedStyle(canvas).color)
    draw()
  }
  return { draw, resize }
}

export const asciiSharksPrimitive = definePrimitive({
  name: "ascii-sharks",
  options: {
    count: "number",
    speed: "number",
    cellSize: "number",
    species: "string",
    paused: "boolean",
    defaultPaused: "boolean",
    onPausedChange: "callback",
  },
  controlled: ["paused"],
  state: (options: AsciiSharksOptions) => ({ paused: options.paused ?? options.defaultPaused ?? false }),
  sync: (options) => (options.paused === undefined ? {} : { paused: options.paused }),
  api: (context) => {
    const change = createChange(context)
    return {
      pause: () => change("paused", true, { reason: "pause" }),
      play: () => change("paused", false, { reason: "play" }),
      mount(canvas: HTMLCanvasElement) {
        const scene = ocean(canvas, context.options)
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
