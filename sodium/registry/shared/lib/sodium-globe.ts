import { observeMotion } from "./sodium-ambient-motion"
import { watchClock } from "./sodium-clock"
import { landRows } from "./sodium-globe-land"

export type GlobePoint = { latitude: number; longitude: number }
export type GlobeProps = GlobePoint & {
  label?: string
  at?: number
  grid?: boolean
  marker?: boolean
  duration?: number
}

const rad = Math.PI / 180
const turn = 2 * Math.PI
const half = Math.PI / 2
type Vector = [number, number, number]

function vector(lat: number, lng: number): Vector {
  const r = Math.cos(lat * rad)
  return [r * Math.sin(lng * rad), Math.sin(lat * rad), r * Math.cos(lng * rad)]
}

function sunlight(at: number) {
  const year = new Date(at).getUTCFullYear()
  const start = Date.UTC(year, 0, 1)
  const gamma = (turn * (at - start - 43_200_000)) / (Date.UTC(year + 1, 0, 1) - start)
  const c = Math.cos(gamma),
    s = Math.sin(gamma),
    c2 = Math.cos(2 * gamma),
    s2 = Math.sin(2 * gamma)
  const minutes = 229.18 * (0.000075 + 0.001868 * c - 0.032077 * s - 0.014615 * c2 - 0.040849 * s2)
  const dec =
    0.006918 -
    0.399912 * c +
    0.070257 * s -
    0.006758 * c2 +
    0.000907 * s2 -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma)
  return vector(dec / rad, 180 - ((at % 86_400_000) / 60_000 + minutes) / 4)
}

function dot(a: Vector, b: Vector) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

export function isDaylight(point: GlobePoint, at = Date.now()) {
  return dot(vector(point.latitude, point.longitude), sunlight(at)) > 0
}

function camera(latitude: number, longitude: number) {
  const front = vector(latitude, longitude)
  const right = vector(0, longitude + 90)
  const down = vector(latitude - 90, longitude)
  return { front, right, down }
}

function geography() {
  const land: Vector[] = []
  for (const [i, row] of landRows.entries()) {
    const lat = i - 89.5
    const width = Math.round(360 * Math.cos(lat * rad))
    for (let j = 0; j < row.length; j += 2) {
      for (let x = row[j]; x < row[j + 1]; x++) land.push(vector(lat, ((x + 0.5) * 360) / width - 180))
    }
  }
  const lines: Vector[][] = []
  for (let lat = -75; lat <= 75; lat += 15) lines.push(Array.from({ length: 181 }, (_, i) => vector(lat, i * 2)))
  for (let lng = 0; lng < 360; lng += 15) lines.push(Array.from({ length: 91 }, (_, i) => vector(i * 2 - 90, lng)))
  return { land, lines }
}

let earth: ReturnType<typeof geography> | undefined
function draw(ctx: CanvasRenderingContext2D, ink: string, center: GlobePoint, sun: Vector, grid: boolean) {
  const { land, lines } = (earth ??= geography())
  const { front, right, down } = camera(center.latitude, center.longitude)
  const size = ctx.canvas.width
  const r = size * 0.46
  const pixel = 2 / r
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, size, size)
  ctx.setTransform(r, 0, 0, r, size / 2, size / 2)
  ctx.strokeStyle = ctx.fillStyle = ink
  ctx.beginPath()
  ctx.arc(0, 0, 1, 0, turn)
  ctx.globalAlpha = 0.025
  ctx.fill()
  ctx.lineWidth = pixel * 0.75
  ctx.globalAlpha = 0.28
  ctx.stroke()

  ctx.save()
  ctx.rotate(Math.atan2(dot(sun, down), dot(sun, right)))
  const depth = dot(sun, front)
  ctx.beginPath()
  ctx.ellipse(0, 0, Math.abs(depth), 1, 0, half, -half, depth < 0)
  ctx.globalAlpha = 0.24
  ctx.stroke()
  ctx.arc(0, 0, 1, -half, half)
  ctx.globalAlpha = 0.065
  ctx.fill()
  ctx.restore()
  if (grid) {
    ctx.beginPath()
    for (const line of lines) {
      let connected = false
      for (const point of line) {
        if (dot(point, front) < 0) {
          connected = false
          continue
        }
        const x = dot(point, right),
          y = dot(point, down)
        if (connected) ctx.lineTo(x, y)
        else ctx.moveTo(x, y)
        connected = true
      }
    }
    ctx.lineWidth = pixel * 0.65
    ctx.globalAlpha = 0.14
    ctx.stroke()
    ctx.beginPath()
    for (let i = 0; i < 60; i++) {
      const a = (i * turn) / 60,
        x = Math.cos(a),
        y = Math.sin(a)
      const length = i % 5 === 0 ? 1.071 : 1.045
      ctx.moveTo(x * 1.025, y * 1.025)
      ctx.lineTo(x * length, y * length)
    }
    ctx.lineWidth = pixel
    ctx.globalAlpha = 0.36
    ctx.stroke()
  }

  const bands = Array.from({ length: 12 }, () => new Path2D())
  for (const point of land) {
    const z = dot(point, front)
    if (z <= 0) continue
    const x = dot(point, right),
      y = dot(point, down)
    const light = dot(point, sun)
    const shade = (light > 0 ? 8 + light * 2 : 4 + (1 + light) * 1.5) + (1 - z)
    const path = bands[Math.min(11, Math.round(shade))]
    const radius = 0.00325 + Math.sqrt(z) * 0.0035
    path.moveTo(x + radius, y)
    path.arc(x, y, radius, 0, turn)
  }
  bands.forEach((path, i) => {
    ctx.globalAlpha = (i + 1) / 12
    ctx.fill(path)
  })
}

const wrap = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180
function locationOf(point: GlobePoint) {
  return {
    latitude: Number.isFinite(point.latitude) ? Math.max(-90, Math.min(90, point.latitude)) : 0,
    longitude: Number.isFinite(point.longitude) ? wrap(point.longitude) : 0,
  }
}

export function mountGlobe(canvas: HTMLCanvasElement, initial: GlobeProps) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  const win = canvas.ownerDocument.defaultView!
  const reduced = win.matchMedia("(prefers-reduced-motion: reduce)")
  const dark = win.matchMedia("(prefers-color-scheme: dark)")
  let options = initial
  let target = locationOf(options)
  let center = target
  let sun = sunlight(options.at ?? Date.now())
  let visible = false
  let ink = ""
  let frame = 0
  let stopClock: (() => void) | undefined
  const paint = () => {
    if (visible && canvas.width) draw(ctx, ink, center, sun, options.grid !== false)
  }
  const resize = () => {
    if (!visible) return
    const size = Math.min(2048, Math.round(canvas.clientWidth * 2))
    if (canvas.width !== size) canvas.width = canvas.height = size
    ink = win.getComputedStyle(canvas).color
    paint()
  }
  const settle = () => {
    win.cancelAnimationFrame(frame)
    center = target
    canvas.removeAttribute("data-turning")
    paint()
  }
  const turnTo = (point: GlobePoint) => {
    const start = center
    target = point
    const latitude = target.latitude - start.latitude,
      longitude = wrap(target.longitude - start.longitude)
    const distance = Math.min(1, Math.hypot(latitude, longitude) / 120)
    const duration = (options.duration ?? 820) * (0.5 + 0.5 * distance)
    if (!visible || reduced.matches || !(duration > 0) || !Number.isFinite(duration)) return settle()
    win.cancelAnimationFrame(frame)
    canvas.setAttribute("data-turning", "")
    const begin = win.performance.now()
    const tick = (time: number) => {
      const t = Math.max(0, (time - begin) / duration)
      if (t >= 1) return settle()
      const amount = 1 - (1 - t) ** 3
      center = { latitude: start.latitude + latitude * amount, longitude: start.longitude + longitude * amount }
      paint()
      frame = win.requestAnimationFrame(tick)
    }
    frame = win.requestAnimationFrame(tick)
  }
  const clock = () => {
    stopClock?.()
    if (options.at !== undefined) sun = sunlight(options.at)
    else if (visible)
      stopClock = watchClock(
        (now) => {
          sun = sunlight(now.getTime())
          paint()
        },
        { document: canvas.ownerDocument },
      )
  }
  const stopObserving = observeMotion(canvas, (active) => {
    if (visible === active) return
    visible = active
    clock()
    if (visible) resize()
    else settle()
  })
  const sizes = new ResizeObserver(resize)
  sizes.observe(canvas)
  const theme = new MutationObserver(resize)
  for (let el: HTMLElement | null = canvas; el; el = el.parentElement) {
    theme.observe(el, { attributes: true, attributeFilter: ["data-theme", "class", "style"] })
  }
  dark.addEventListener("change", resize)
  reduced.addEventListener("change", settle)
  return {
    update(next: GlobeProps) {
      const previous = options
      options = next
      const point = locationOf(next)
      if (next.at !== previous.at) clock()
      if (point.latitude !== target.latitude || point.longitude !== target.longitude) turnTo(point)
      else if (next.grid !== previous.grid || next.at !== previous.at) paint()
    },
    destroy() {
      stopObserving()
      stopClock?.()
      sizes.disconnect()
      theme.disconnect()
      win.cancelAnimationFrame(frame)
      dark.removeEventListener("change", resize)
      reduced.removeEventListener("change", settle)
    },
  }
}
