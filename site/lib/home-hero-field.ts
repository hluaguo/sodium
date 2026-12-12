const clamp = (value: number) => Math.min(1, Math.max(0, value))
const array = (length: number) => new Float32Array(length)

type Point = { x: number; y: number }
type Pulse = Point & { time: number; strength: number }
type Attraction = Point & { until: number }

export function createHeroField(root: HTMLElement, canvas: HTMLCanvasElement, wordmark: HTMLElement) {
  const context = canvas.getContext("2d")
  const raster = document.createElement("canvas")
  const text = raster.getContext("2d", { willReadFrequently: true })
  if (!context || !text) return

  let rect = root.getBoundingClientRect()
  let width = 0
  let height = 0
  let cell = 12
  let wordSize = 5.2
  let fieldAlpha = 1
  let inkAlpha = 0.88
  let energy = 0.45
  let speed = 0.5
  let trailStrength = 0.45
  let pushRadius = 70
  let pushForce = 3
  let color = ""
  let homeX = array(0)
  let homeY = array(0)
  let x = array(0)
  let y = array(0)
  let vx = array(0)
  let vy = array(0)
  let ink = new Uint8Array(0)
  let calm = array(0)
  let pointerOn = false
  let pointerX = 0
  let pointerY = 0
  let lastActivity = 0
  let lastTrail = -Infinity
  let trail: Pulse[] = []
  let pulses: Pulse[] = []
  let attractions: Attraction[] = []

  const position = () => {
    rect = root.getBoundingClientRect()
  }
  const readStyle = () => {
    const style = getComputedStyle(root)
    const value = (name: string, fallback: number) => {
      const number = Number.parseFloat(style.getPropertyValue(name))
      return Number.isFinite(number) ? number : fallback
    }
    color = style.color
    cell = Math.max(3, value("--hero-cell-size", 12))
    wordSize = Math.max(0, value("--hero-dot-size", 5.2))
    fieldAlpha = value("--hero-field-alpha", 1)
    energy = clamp(value("--hero-field-energy", 0.45))
    speed = Math.max(0, value("--hero-field-speed", 0.5))
    inkAlpha = value("--hero-ink-alpha", 0.88)
    trailStrength = value("--hero-trail-strength", 0.45)
    pushRadius = Math.max(1, value("--hero-push-radius", 70))
    pushForce = value("--hero-push-force", 3)
    return style.getPropertyValue("--site-font-display").trim()
  }
  const recalm = () => {
    position()
    const bounds = [...root.querySelectorAll<HTMLElement>("[data-calm]")].map((element) => {
      const b = element.getBoundingClientRect()
      return {
        l: b.left - rect.left - 20,
        t: b.top - rect.top - 20,
        r: b.right - rect.left + 20,
        b: b.bottom - rect.top + 20,
      }
    })
    for (let i = 0; i < calm.length; i++) {
      let strength = 1
      for (const b of bounds) {
        const dx = Math.max(b.l - homeX[i]!, 0, homeX[i]! - b.r)
        const dy = Math.max(b.t - homeY[i]!, 0, homeY[i]! - b.b)
        strength = Math.min(strength, clamp(Math.hypot(dx, dy) / 50))
      }
      calm[i] = ink[i] ? 1 : 0.06 + 0.94 * strength
    }
  }
  const build = () => {
    position()
    const family = readStyle()
    width = Math.round(rect.width)
    height = Math.round(rect.height)
    if (!width || !height) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    raster.width = width
    raster.height = height
    const region = wordmark.getBoundingClientRect()
    text.font = `900 100px ${family}`
    const m = text.measureText("SODIUM")
    const fontSize = Math.min(
      (100 * (width - 2 * cell)) / m.width,
      (100 * region.height) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent),
    )
    text.font = `900 ${fontSize}px ${family}`
    text.textAlign = "center"
    const metrics = text.measureText("SODIUM")
    const baseline =
      region.top - rect.top + (region.height + metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2
    text.fillText("SODIUM", width / 2, baseline)
    const pixels = text.getImageData(0, 0, width, height).data
    const columns = Math.floor(width / cell)
    const count = columns * Math.floor(height / cell)
    homeX = array(count)
    homeY = array(count)
    ink = new Uint8Array(count)
    calm = array(count)
    for (let i = 0; i < count; i++) {
      const px = ((i % columns) + 0.5) * cell
      const py = (Math.floor(i / columns) + 0.5) * cell
      homeX[i] = px
      homeY[i] = py
      ink[i] = pixels[(Math.floor(py) * width + Math.floor(px)) * 4 + 3]! > 120 ? 1 : 0
    }
    x = homeX.slice()
    y = homeY.slice()
    vx = array(count)
    vy = array(count)
    recalm()
  }
  const pointer = (event: PointerEvent, time: number) => {
    pointerX = event.clientX - rect.left
    pointerY = event.clientY - rect.top
    pointerOn = true
    lastActivity = time
    if (time - lastTrail < 24) return
    lastTrail = time
    trail.push({ x: pointerX, y: pointerY, time, strength: trailStrength })
    if (trail.length > 14) trail.shift()
  }
  const clearPointer = () => {
    pointerOn = false
  }
  const impulse = (px: number, py: number, time: number, strength = 1) => {
    pulses.push({ x: px, y: py, time, strength })
    lastActivity = time
  }
  const attract = (px: number, py: number, time: number) => {
    attractions.push({ x: px, y: py, until: time + 520 })
    lastActivity = time
  }
  const settle = () => {
    x.set(homeX)
    y.set(homeY)
    vx.fill(0)
    vy.fill(0)
    pulses = []
    attractions = []
    trail = []
    clearPointer()
  }
  const draw = (now: number, dt: number, reduced = false) => {
    if (!width || !height) return
    context.clearRect(0, 0, width, height)
    context.fillStyle = color
    if (reduced) settle()
    pulses = pulses.filter((m) => now - m.time < 2200)
    trail = trail.filter((m) => now - m.time < 700)
    attractions = attractions.filter((m) => now < m.until)
    const amb = reduced ? 0.12 : Math.max(0.12, 1 - Math.max(0, now - lastActivity - 2500) / 4000)
    const t = reduced ? 0 : now * speed
    const sw = 0.5 + energy * 2
    const step = reduced ? 0 : Math.min(2, dt / (1000 / 60))
    const damping = 0.8 ** step
    for (let i = 0; i < x.length; i++) {
      const hx = homeX[i]!
      const hy = homeY[i]!
      const px = x[i]!
      const py = y[i]!
      let sx = vx[i]! + (hx - px) * 0.06 * step
      let sy = vy[i]! + (hy - py) * 0.06 * step
      if (pointerOn) {
        const dx = px - pointerX
        const dy = py - pointerY
        const d2 = dx * dx + dy * dy
        if (d2 < pushRadius ** 2) {
          const force = ((1 - d2 / pushRadius ** 2) * pushForce * step) / (Math.sqrt(d2) || 1)
          sx += dx * force
          sy += dy * force
        }
      }
      let heat = 0
      for (const m of pulses) {
        const dx = hx - m.x
        const dy = hy - m.y
        const distance = Math.hypot(dx, dy) || 1
        const band = Math.abs(distance - (now - m.time) * 0.85)
        if (band < 70) {
          const force = (1 - band / 70) * m.strength * (1 - (now - m.time) / 2200)
          sx += (dx / distance) * force * 2.2 * step
          sy += (dy / distance) * force * 2.2 * step
          heat += force * 0.7
        }
      }
      for (const at of attractions) {
        const dx = at.x - px
        const dy = at.y - py
        const distance = Math.hypot(dx, dy) || 1
        if (distance < 380) {
          const force = 2.2 * (1 - distance / 380)
          sx += (dx / distance) * force * step
          sy += (dy / distance) * force * step
          heat += force * 0.3
        }
      }
      vx[i] = sx * damping
      vy[i] = sy * damping
      x[i] = px + vx[i]! * step
      y[i] = py + vy[i]! * step
      if (ink[i]) {
        context.globalAlpha = clamp(inkAlpha)
        context.fillRect(x[i]! - wordSize / 2, y[i]! - wordSize / 2, wordSize, wordSize)
        continue
      }
      let value =
        (0.5 +
          0.25 * Math.sin(hx * 0.018 + t * 0.0006 * sw + Math.sin(hy * 0.026 + t * 0.0004 * sw) * 2) +
          0.25 * Math.sin(hy * 0.045 - t * 0.0008 * sw + hx * 0.007)) *
        (0.12 + energy * 0.5) *
        (0.35 + 0.65 * amb)
      for (const q of trail) {
        const dx = hx - q.x
        const dy = hy - q.y
        value += q.strength * (1 - (now - q.time) / 700) * Math.exp(-(dx * dx + dy * dy) / 1800)
      }
      const v = clamp((value + Math.min(1, Math.hypot(sx, sy) / 5) * 0.45 + heat) * calm[i]!)
      if (v < 0.05) continue
      const size = 1.2 + v * 2.8
      context.globalAlpha = clamp((0.09 + 0.5 * v) * fieldAlpha)
      context.fillRect(x[i]! - size / 2, y[i]! - size / 2, size, size)
    }
    context.globalAlpha = 1
  }
  return { build, recalm, draw, pointer, clearPointer, position, readStyle, impulse, attract }
}
