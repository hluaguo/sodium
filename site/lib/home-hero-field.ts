const clamp = (value: number) => (value <= 0 ? 0 : value >= 1 ? 1 : value)
const array = (length: number) => new Float32Array(length)

const SIN_BITS = 12
const SIN_SIZE = 1 << SIN_BITS
const SIN_MASK = SIN_SIZE - 1
const RAD_TO_IDX = SIN_SIZE / (Math.PI * 2)
const SIN_TABLE = new Float32Array(SIN_SIZE)
for (let i = 0; i < SIN_SIZE; i++) SIN_TABLE[i] = Math.sin((i / SIN_SIZE) * Math.PI * 2)
const fastSin = (angle: number) => SIN_TABLE[((angle * RAD_TO_IDX) | 0) & SIN_MASK]!

const BUCKETS = 16

type Point = { x: number; y: number }
type Pulse = Point & { time: number; strength: number }
type Attraction = Point & { until: number }

export function createHeroField(root: HTMLElement, canvas: HTMLCanvasElement, wordmark: HTMLElement) {
  const context = canvas.getContext("2d")
  const raster = document.createElement("canvas")
  const text = raster.getContext("2d", { willReadFrequently: true })
  if (!context || !text) return

  let rect = root.getBoundingClientRect()
  let rectDirty = false
  let width = 0
  let height = 0
  let columns = 0
  let rows = 0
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
  let inkIndices = new Uint32Array(0)
  let fieldIndices = new Uint32Array(0)
  let colWave1 = array(0)
  let colWave2 = array(0)
  let rowWave1 = array(0)
  let rowWave2 = array(0)
  let rowSin1 = array(0)
  let bucketIdx = new Uint32Array(0)
  let bucketNext = new Int32Array(0)
  let bucketSize = array(0)
  const bucketHead = new Int32Array(BUCKETS)
  let settled = true
  let pointerOn = false
  let pointerX = 0
  let pointerY = 0
  let lastActivity = 0
  let lastTrail = -Infinity
  let trail: Pulse[] = []
  let pulses: Pulse[] = []
  let attractions: Attraction[] = []

  const position = () => {
    rectDirty = true
  }
  const syncRect = () => {
    rect = root.getBoundingClientRect()
    rectDirty = false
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
    syncRect()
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
      if (ink[i]) {
        calm[i] = 1
        continue
      }
      const hx = homeX[i]!
      const hy = homeY[i]!
      let strength = 1
      for (const b of bounds) {
        const dx = hx < b.l ? b.l - hx : hx > b.r ? hx - b.r : 0
        const dy = hy < b.t ? b.t - hy : hy > b.b ? hy - b.b : 0
        const d = dx === 0 && dy === 0 ? 0 : Math.sqrt(dx * dx + dy * dy) / 50
        if (d < strength) strength = d
      }
      calm[i] = 0.06 + 0.94 * strength
    }
  }
  const build = () => {
    syncRect()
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
    columns = Math.floor(width / cell)
    rows = Math.floor(height / cell)
    const count = columns * rows
    homeX = array(count)
    homeY = array(count)
    ink = new Uint8Array(count)
    calm = array(count)
    colWave1 = array(columns)
    colWave2 = array(columns)
    rowWave1 = array(rows)
    rowWave2 = array(rows)
    rowSin1 = array(rows)
    for (let c = 0; c < columns; c++) {
      const px = (c + 0.5) * cell
      colWave1[c] = px * 0.018
      colWave2[c] = px * 0.007
    }
    for (let r = 0; r < rows; r++) {
      const py = (r + 0.5) * cell
      rowWave1[r] = py * 0.026
      rowWave2[r] = py * 0.045
    }
    let inkCount = 0
    for (let r = 0; r < rows; r++) {
      const py = (r + 0.5) * cell
      const rowOffset = Math.floor(py) * width
      const base = r * columns
      for (let c = 0; c < columns; c++) {
        const i = base + c
        const px = (c + 0.5) * cell
        homeX[i] = px
        homeY[i] = py
        const isInk = pixels[(rowOffset + Math.floor(px)) * 4 + 3]! > 120 ? 1 : 0
        ink[i] = isInk
        if (isInk) inkCount++
      }
    }
    inkIndices = new Uint32Array(inkCount)
    fieldIndices = new Uint32Array(count - inkCount)
    let ii = 0
    let fi = 0
    for (let i = 0; i < count; i++) {
      if (ink[i]) inkIndices[ii++] = i
      else fieldIndices[fi++] = i
    }
    bucketIdx = new Uint32Array(fieldIndices.length)
    bucketNext = new Int32Array(fieldIndices.length)
    bucketSize = array(fieldIndices.length)
    x = homeX.slice()
    y = homeY.slice()
    vx = array(count)
    vy = array(count)
    settled = true
    recalm()
  }
  const pointer = (event: PointerEvent, time: number) => {
    if (rectDirty) syncRect()
    pointerX = event.clientX - rect.left
    pointerY = event.clientY - rect.top
    pointerOn = true
    settled = false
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
    settled = false
    lastActivity = time
  }
  const attract = (px: number, py: number, time: number) => {
    attractions.push({ x: px, y: py, until: time + 520 })
    settled = false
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
    settled = true
    clearPointer()
  }
  const draw = (now: number, dt: number, reduced = false) => {
    if (!width || !height) return
    context.clearRect(0, 0, width, height)
    context.fillStyle = color
    if (reduced) settle()
    if (pulses.length) pulses = pulses.filter((m) => now - m.time < 2200)
    if (trail.length) trail = trail.filter((m) => now - m.time < 700)
    if (attractions.length) attractions = attractions.filter((m) => now < m.until)

    const amb = reduced ? 0.12 : Math.max(0.12, 1 - Math.max(0, now - lastActivity - 2500) / 4000)
    const t = reduced ? 0 : now * speed
    const sw = 0.5 + energy * 2
    const step = reduced ? 0 : Math.min(2, dt / (1000 / 60))
    const damping = 0.8 ** step
    const hasForces = !reduced && (pointerOn || pulses.length > 0 || attractions.length > 0)
    const runPhysics = !reduced && (!settled || hasForces)

    const pushR2 = pushRadius * pushRadius
    const pulseCount = pulses.length
    const pulseX = pulseCount ? new Float32Array(pulseCount) : undefined
    const pulseY = pulseCount ? new Float32Array(pulseCount) : undefined
    const pulseR = pulseCount ? new Float32Array(pulseCount) : undefined
    const pulseMinR2 = pulseCount ? new Float32Array(pulseCount) : undefined
    const pulseMaxR2 = pulseCount ? new Float32Array(pulseCount) : undefined
    const pulseAmp = pulseCount ? new Float32Array(pulseCount) : undefined
    for (let j = 0; j < pulseCount; j++) {
      const m = pulses[j]!
      const age = now - m.time
      const r = age * 0.85
      const minR = r > 70 ? r - 70 : 0
      const maxR = r + 70
      pulseX![j] = m.x
      pulseY![j] = m.y
      pulseR![j] = r
      pulseMinR2![j] = minR * minR
      pulseMaxR2![j] = maxR * maxR
      pulseAmp![j] = m.strength * (1 - age / 2200)
    }

    const attractCount = attractions.length
    const attractX = attractCount ? new Float32Array(attractCount) : undefined
    const attractY = attractCount ? new Float32Array(attractCount) : undefined
    for (let j = 0; j < attractCount; j++) {
      attractX![j] = attractions[j]!.x
      attractY![j] = attractions[j]!.y
    }

    const trailCount = trail.length
    const trailX = trailCount ? new Float32Array(trailCount) : undefined
    const trailY = trailCount ? new Float32Array(trailCount) : undefined
    const trailAmp = trailCount ? new Float32Array(trailCount) : undefined
    for (let j = 0; j < trailCount; j++) {
      const q = trail[j]!
      trailX![j] = q.x
      trailY![j] = q.y
      trailAmp![j] = q.strength * (1 - (now - q.time) / 700)
    }

    const t1 = t * 0.0006 * sw
    const t2 = t * 0.0004 * sw
    const t3 = t * 0.0008 * sw
    for (let r = 0; r < rows; r++) rowSin1[r] = fastSin(rowWave1[r]! + t2) * 2
    const waveScale = (0.12 + energy * 0.5) * (0.35 + 0.65 * amb)

    let stillMoving = false
    const halfWord = wordSize * 0.5
    context.globalAlpha = clamp(inkAlpha)
    context.beginPath()
    if (runPhysics) {
      for (let k = 0; k < inkIndices.length; k++) {
        const i = inkIndices[k]!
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
          if (d2 < pushR2) {
            const force = ((1 - d2 / pushR2) * pushForce * step) / (Math.sqrt(d2) || 1)
            sx += dx * force
            sy += dy * force
          }
        }
        for (let j = 0; j < pulseCount; j++) {
          const dx = hx - pulseX![j]!
          const dy = hy - pulseY![j]!
          const d2 = dx * dx + dy * dy
          if (d2 < pulseMinR2![j]! || d2 > pulseMaxR2![j]!) continue
          const distance = Math.sqrt(d2) || 1
          const band = Math.abs(distance - pulseR![j]!)
          if (band < 70) {
            const force = (1 - band / 70) * pulseAmp![j]!
            const mult = (force * 2.2 * step) / distance
            sx += dx * mult
            sy += dy * mult
          }
        }
        for (let j = 0; j < attractCount; j++) {
          const dx = attractX![j]! - px
          const dy = attractY![j]! - py
          const d2 = dx * dx + dy * dy
          if (d2 >= 144400) continue
          const distance = Math.sqrt(d2) || 1
          const force = (2.2 * (1 - distance / 380) * step) / distance
          sx += dx * force
          sy += dy * force
        }
        const nvx = sx * damping
        const nvy = sy * damping
        const nx = px + nvx * step
        const ny = py + nvy * step
        vx[i] = nvx
        vy[i] = nvy
        x[i] = nx
        y[i] = ny
        if (
          !stillMoving &&
          (Math.abs(nvx) > 0.015 || Math.abs(nvy) > 0.015 || Math.abs(nx - hx) > 0.05 || Math.abs(ny - hy) > 0.05)
        )
          stillMoving = true
        context.rect(nx - halfWord, ny - halfWord, wordSize, wordSize)
      }
    } else {
      for (let k = 0; k < inkIndices.length; k++) {
        const i = inkIndices[k]!
        context.rect(homeX[i]! - halfWord, homeY[i]! - halfWord, wordSize, wordSize)
      }
    }
    context.fill()

    bucketHead.fill(-1)
    let used = 0
    for (let k = 0; k < fieldIndices.length; k++) {
      const i = fieldIndices[k]!
      const hx = homeX[i]!
      const hy = homeY[i]!
      let nx = hx
      let ny = hy
      let heat = 0
      let speedBoost = 0
      if (runPhysics) {
        const px = x[i]!
        const py = y[i]!
        let sx = vx[i]! + (hx - px) * 0.06 * step
        let sy = vy[i]! + (hy - py) * 0.06 * step
        if (pointerOn) {
          const dx = px - pointerX
          const dy = py - pointerY
          const d2 = dx * dx + dy * dy
          if (d2 < pushR2) {
            const force = ((1 - d2 / pushR2) * pushForce * step) / (Math.sqrt(d2) || 1)
            sx += dx * force
            sy += dy * force
          }
        }
        for (let j = 0; j < pulseCount; j++) {
          const dx = hx - pulseX![j]!
          const dy = hy - pulseY![j]!
          const d2 = dx * dx + dy * dy
          if (d2 < pulseMinR2![j]! || d2 > pulseMaxR2![j]!) continue
          const distance = Math.sqrt(d2) || 1
          const band = Math.abs(distance - pulseR![j]!)
          if (band < 70) {
            const force = (1 - band / 70) * pulseAmp![j]!
            const mult = (force * 2.2 * step) / distance
            sx += dx * mult
            sy += dy * mult
            heat += force * 0.7
          }
        }
        for (let j = 0; j < attractCount; j++) {
          const dx = attractX![j]! - px
          const dy = attractY![j]! - py
          const d2 = dx * dx + dy * dy
          if (d2 >= 144400) continue
          const distance = Math.sqrt(d2) || 1
          const force = 2.2 * (1 - distance / 380)
          const mult = (force * step) / distance
          sx += dx * mult
          sy += dy * mult
          heat += force * 0.3
        }
        const nvx = sx * damping
        const nvy = sy * damping
        nx = px + nvx * step
        ny = py + nvy * step
        vx[i] = nvx
        vy[i] = nvy
        x[i] = nx
        y[i] = ny
        const mag2 = sx * sx + sy * sy
        if (mag2 > 0.0001) {
          const mag = Math.sqrt(mag2) * 0.2
          speedBoost = (mag > 1 ? 1 : mag) * 0.45
        }
        if (
          !stillMoving &&
          (Math.abs(nvx) > 0.015 || Math.abs(nvy) > 0.015 || Math.abs(nx - hx) > 0.05 || Math.abs(ny - hy) > 0.05)
        )
          stillMoving = true
      }

      const row = (i / columns) | 0
      const col = i - row * columns
      let value =
        (0.5 +
          0.25 * fastSin(colWave1[col]! + t1 + rowSin1[row]!) +
          0.25 * fastSin(rowWave2[row]! - t3 + colWave2[col]!)) *
        waveScale
      if (trailCount) {
        for (let j = 0; j < trailCount; j++) {
          const dx = hx - trailX![j]!
          const dy = hy - trailY![j]!
          const d2 = dx * dx + dy * dy
          if (d2 < 10000) value += trailAmp![j]! * Math.exp(-d2 / 1800)
        }
      }
      const v = clamp((value + speedBoost + heat) * calm[i]!)
      if (v < 0.05) continue
      const alpha = clamp((0.09 + 0.5 * v) * fieldAlpha)
      const b = Math.min(BUCKETS - 1, (alpha * BUCKETS) | 0)
      const slot = used++
      bucketIdx[slot] = i
      bucketSize[slot] = 1.2 + v * 2.8
      bucketNext[slot] = bucketHead[b]!
      bucketHead[b] = slot
    }

    if (runPhysics && !hasForces && !stillMoving) {
      x.set(homeX)
      y.set(homeY)
      vx.fill(0)
      vy.fill(0)
      settled = true
    }

    for (let b = 0; b < BUCKETS; b++) {
      let slot = bucketHead[b]!
      if (slot < 0) continue
      context.globalAlpha = (b + 0.5) / BUCKETS
      context.beginPath()
      while (slot >= 0) {
        const i = bucketIdx[slot]!
        const size = bucketSize[slot]!
        const half = size * 0.5
        context.rect(x[i]! - half, y[i]! - half, size, size)
        slot = bucketNext[slot]!
      }
      context.fill()
    }
    context.globalAlpha = 1
  }
  return { build, recalm, draw, pointer, clearPointer, position, readStyle, impulse, attract }
}
