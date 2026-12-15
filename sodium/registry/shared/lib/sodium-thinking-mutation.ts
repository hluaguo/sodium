import { observeMotion } from "./sodium-ambient-motion"

export const thinkingPhases = {
  thinking: "Thinking",
  composing: "Composing",
  listening: "Listening",
  searching: "Searching",
  writing: "Writing",
  verifying: "Verifying",
  planning: "Planning",
  connecting: "Connecting",
  working: "Working",
  solving: "Solving",
}

export type ThinkingPhase = keyof typeof thinkingPhases
type Form = ThinkingPhase | "done"

const turn = 2 * Math.PI
const extent = 0.415
const spin = 0.61803398875
const { sin, cos } = Math

function particles(columns: number, rows: number) {
  const count = columns * rows
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    angle: ((i % columns) * turn) / columns,
    band: (Math.floor(i / columns) + 0.5) / rows,
    index: (i + 0.5) / count,
    seed: (i * spin) % 1,
    screenX: 0,
    screenY: 0,
    x: 0,
    y: 0,
    z: 0,
    weight: 0,
  }))
}

type Particle = ReturnType<typeof particles>[number]

function advance(p: Particle, form: Form, t: number, follow: number, rows: number, stride: number) {
  const { angle, band, index, seed } = p
  const a = angle + 0.42 * t
  let x: number, y: number, z: number
  let weight = 1
  switch (form) {
    case "thinking": {
      const u = angle + band * 0.42 + t * 0.35
      const v = 3 * u + t * 0.65 + band * turn
      const r = 0.77 + 0.14 * cos(v) + 0.08 * sin(3 * u - t) * sin(1.3 * t)
      x = r * cos(u)
      y = r * sin(u)
      z = 0.45 * sin(v) + 0.42 * cos(2 * u - t)
      break
    }
    case "writing":
    case "composing": {
      const u = a + (band - 0.5) * 0.88 * sin(t * 0.82 + 0.9)
      const tilt = 0.61 * sin(2 * u + t * 0.7) + 0.2 * cos(u - t)
      const v = tilt + (band - 0.5) * 1.45
      x = cos(v) * sin(u)
      y = sin(v)
      z = cos(v) * cos(u)
      break
    }
    case "listening": {
      const pulse = 0.25 * sin(4 * angle + t * 3) + 0.18 * sin(7 * angle - t * 2)
      const r = 0.42 + band * (0.39 + pulse * 0.48)
      x = r * cos(angle)
      y = r * sin(angle)
      z = 0.6 * cos(turn * band - t * 2) + pulse
      break
    }
    case "searching": {
      const r = Math.sqrt(index)
      const u = r * rows * 0.55 * turn - t
      x = r * cos(u)
      y = r * sin(u)
      z = 0.3 * sin(2 * u) + 0.7 * cos(u - t * 1.8)
      break
    }
    case "planning": {
      const v = Math.asin(2 * band - 1)
      const h = sin(v)
      const w = cos(v) * cos(a)
      x = cos(v) * sin(a)
      y = h * 0.94 - w * 0.34
      z = h * 0.34 + w * 0.94
      break
    }
    case "connecting":
    case "working": {
      const node = form === "connecting"
      const u = (node ? (p.id / stride) * spin : seed) * turn + t * 0.52
      const h = 2 * index - 1
      const r = Math.sqrt(1 - h * h)
      const pitch = 0.42 * t + 0.67
      const radius = form === "working" ? 0.72 + 0.27 * sin(index * 157 + t) : 1
      x = r * cos(u) * radius
      y = (h * cos(pitch) - r * sin(u) * sin(pitch)) * radius
      z = (h * sin(pitch) + r * sin(u) * cos(pitch)) * radius
      weight = node ? Number(p.id % stride === 0) : 0.72 + 0.28 * sin(113 * seed + t * 3)
      break
    }
    case "verifying":
    case "solving": {
      const u = index * turn
      const r = 0.68 + 0.27 * cos(3 * u + t) + 0.035 * cos(angle)
      x = r * cos(2 * u + t * 0.38)
      y = r * sin(2 * u + t * 0.38)
      z = sin(3 * u + t)
      break
    }
    case "done": {
      x = 1.48 * index - 0.74
      y = 0.48 - Math.abs(x + 0.22)
      z = 0.85
      weight = Math.max(1, rows * 0.14)
      break
    }
  }
  p.x += (x - p.x) * follow
  p.y += (y - p.y) * follow
  p.z += (z - p.z) * follow
  p.weight += (weight - p.weight) * follow
}

export function mountThinkingMutation(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  const root = canvas.parentElement!
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const dark = matchMedia("(prefers-color-scheme: dark)")
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, force: 0, active: false }
  let form: Form = "thinking"
  let visible = false
  let frame = 0
  let last = 0
  let time = 0
  let settling = 0
  let links = 0
  let rows = 0
  let stride = 1
  let points: Particle[] = []
  let radius = 0
  let dot = 0

  const draw = (follow: number) => {
    const side = canvas.width
    const center = side / 2
    ctx.clearRect(0, 0, side, side)
    pointer.x += (pointer.targetX - pointer.x) * follow
    pointer.y += (pointer.targetY - pointer.y) * follow
    pointer.force += (Number(pointer.active) - pointer.force) * follow
    links += (Number(form === "connecting") - links) * follow
    for (const p of points) {
      if (follow) advance(p, form, time, follow, rows, stride)
      if (p.weight < 0.01) continue
      const depth = Math.max(0, Math.min(1, p.z * 0.5 + 0.5))
      const dx = pointer.x - p.x
      const dy = pointer.y - p.y
      const pull = (pointer.force * (0.48 + depth * 0.32)) / (1 + 4 * (dx * dx + dy * dy))
      p.screenX = center + (p.x + dx * pull) * radius
      p.screenY = center + (p.y + dy * pull) * radius
      ctx.globalAlpha = Math.min(1, (0.16 + 0.84 * depth + pull * 0.45) * p.weight)
      ctx.beginPath()
      const size = dot * (0.65 + depth * 0.55 + links * 0.35)
      ctx.arc(p.screenX, p.screenY, size * Math.max(1, p.weight), 0, turn)
      ctx.fill()
    }
    if (links > 0.01) {
      ctx.lineWidth = dot * 0.5
      ctx.globalAlpha = links * 0.4
      ctx.beginPath()
      const steps = rows < 7 ? [3, 5, 8] : rows < 14 ? [5, 8, 13] : [8, 13, 21]
      for (let i = 0; i < points.length; i += stride) {
        const p = points[i]!
        for (const step of steps) {
          const q = points[i + step * stride]
          if (!q || p.z + q.z < -0.6) continue
          ctx.moveTo(p.screenX, p.screenY)
          ctx.lineTo(q.screenX, q.screenY)
        }
      }
      ctx.stroke()
    }
  }

  const tick = (now: number) => {
    const delta = (now - last) / 1000
    if (delta >= 1 / 30 - 0.001) {
      last = now
      if (form === "done") {
        settling -= delta
        if (settling <= 0) {
          draw(1)
          return
        }
      } else {
        time += Math.min(0.08, delta)
      }
      draw(1 - Math.exp(-delta * 12))
    }
    frame = requestAnimationFrame(tick)
  }

  const update = () => {
    cancelAnimationFrame(frame)
    const phase = (root.dataset.phase ?? "thinking") as ThinkingPhase
    const next = root.dataset.state === "done" ? "done" : phase
    const changed = next !== form
    form = next
    const paused = root.hasAttribute("data-paused") || reduced.matches
    if (!visible || paused || form === "done") pointer.active = false
    const size = canvas.clientWidth
    const side = Math.min(1024, Math.round(size * Math.max(2, devicePixelRatio)))
    if (!side) {
      points = []
      return
    }
    const resized = side !== canvas.width || !points.length
    if (resized) {
      canvas.width = canvas.height = side
      rows = size < 32 ? 5 : size < 56 ? 7 : size < 112 ? 11 : 20
      stride = rows < 9 ? 2 : rows < 14 ? 4 : 8
      points = particles(rows * 2, rows)
      radius = side * extent
      dot = side / (rows * 6.2)
    }
    ctx.fillStyle = ctx.strokeStyle = getComputedStyle(canvas).color
    if (changed) settling = form === "done" ? 0.48 : 0
    const instant = resized || reduced.matches || !visible || (paused && changed)
    if (instant) settling = 0
    draw(instant ? 1 : 0)
    if (visible && !paused && (form !== "done" || settling > 0)) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }

  const track = (event: PointerEvent) => {
    if (reduced.matches || root.hasAttribute("data-paused") || form === "done") return
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const x = (event.clientX - rect.left - rect.width / 2) / (rect.width * extent)
    const y = (event.clientY - rect.top - rect.height / 2) / (rect.height * extent)
    pointer.active = Math.hypot(x, y) < 1.6
    if (pointer.active) {
      pointer.targetX = x
      pointer.targetY = y
    }
  }
  const release = () => {
    pointer.active = false
  }
  const lift = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") release()
  }
  root.addEventListener("pointermove", track)
  root.addEventListener("pointerdown", track)
  root.addEventListener("pointerleave", release)
  root.addEventListener("pointercancel", release)
  root.addEventListener("pointerup", lift)
  const stop = observeMotion(root, (active) => {
    visible = active
    update()
  })
  const resize = new ResizeObserver(update)
  resize.observe(canvas)
  const changes = new MutationObserver(update)
  changes.observe(root, { attributes: true, attributeFilter: ["data-state", "data-phase", "data-paused"] })
  changes.observe(canvas.ownerDocument.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "class", "style"],
  })
  dark.addEventListener("change", update)
  reduced.addEventListener("change", update)
  return () => {
    stop()
    root.removeAttribute("data-offscreen")
    cancelAnimationFrame(frame)
    resize.disconnect()
    changes.disconnect()
    dark.removeEventListener("change", update)
    reduced.removeEventListener("change", update)
    root.removeEventListener("pointermove", track)
    root.removeEventListener("pointerdown", track)
    root.removeEventListener("pointerleave", release)
    root.removeEventListener("pointercancel", release)
    root.removeEventListener("pointerup", lift)
  }
}
