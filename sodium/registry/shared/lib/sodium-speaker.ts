export function drawSpeaker(canvas: HTMLCanvasElement | null) {
  const ctx = canvas?.getContext("2d")
  if (!ctx || !canvas) return
  const layer = canvas.dataset.speakerPart
  const full = 2 * Math.PI
  const ratio = 0.27
  const cx = 400
  const gray = (n: number) => `rgb(${n} ${n} ${n})`
  const metal = (radius: number, stops: number[]) => {
    const gradient = ctx.createLinearGradient(cx - radius, 0, cx + radius, 0)
    stops.forEach((n, index) => gradient.addColorStop(index / (stops.length - 1), gray(n)))
    return gradient
  }
  const silver = metal(254, [84, 185, 222, 235, 223, 212, 190, 161, 141, 117, 78, 52, 104])
  const black = metal(248, [12, 43, 52, 31, 24, 18, 5, 25])
  const rim = metal(254, [100, 244, 152, 250, 240, 180, 130, 202, 240, 120, 62, 245])
  const disk = (y: number, r: number, material: string | CanvasGradient) => {
    ctx.fillStyle = material
    ctx.beginPath()
    ctx.ellipse(cx, y, r, r * ratio, 0, 0, full)
    ctx.fill()
  }
  const barrel = (r: number, y: number, h: number, material: string | CanvasGradient) => {
    ctx.fillStyle = material
    ctx.beginPath()
    ctx.ellipse(cx, y, r, r * ratio, 0, Math.PI, full)
    ctx.ellipse(cx, y + h, r, r * ratio, 0, 0, Math.PI)
    ctx.closePath()
    ctx.fill()
  }
  const spun = (y: number, dark: boolean) => {
    const light = ctx.createConicGradient(-0.7, cx, y)
    const values = dark ? [33, 65, 17, 44, 19, 28, 66, 28, 33] : [183, 246, 202, 255, 179, 238, 191, 249, 183]
    values.forEach((n, i) => light.addColorStop(i / (values.length - 1), gray(n)))
    return light
  }
  ctx.setTransform(canvas.width / 800, 0, 0, canvas.height / 800, 0, 0)
  ctx.clearRect(0, 0, 800, 800)
  if (layer === "shadow") {
    ctx.translate(428, 689)
    ctx.scale(1, 0.143)
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 360)
    shade.addColorStop(0, "#0007")
    shade.addColorStop(0.56, "#0002")
    shade.addColorStop(1, "#0000")
    ctx.fillStyle = shade
    ctx.fillRect(-360, -360, 720, 720)
    return
  }
  if (layer === "driver") {
    barrel(146, 248, 46, black)
    barrel(216, 245, 13, black)
    disk(245, 216, rim)
    disk(245, 212, "#111")
    disk(245, 203, spun(245, true))
    disk(245, 175, "#070707")
    for (let i = 0; i < 22; i++) disk(244 - Math.sin(i / 7) * 6, 169 - i, gray(16 + 26 * Math.sin(i / 7)))
    disk(245, 149, "#111")
    disk(245, 145, spun(245, true))
    disk(245, 78, black)
    disk(242, 71, "#0b0b0b")
    disk(234, 68, spun(234, true))
    for (let i = 0; i < 8; i++) {
      const a = (full * i) / 8
      ctx.beginPath()
      ctx.ellipse(cx + Math.cos(a) * 190, 245 + ratio * Math.sin(a) * 190, 7, 2.8, 0, 0, full)
      ctx.fillStyle = "#030303"
      ctx.fill()
    }
    return
  }
  if (layer === "cap") {
    barrel(247, 235, 12, black)
    barrel(254, 217, 21, silver)
    disk(217, 254, "#fff")
    disk(217, 252, metal(254, [178, 255, 230, 198, 170, 222]))
    disk(217, 237, "#555")
    disk(217, 235, spun(217, false))
    disk(217, 116, "#1a1a1a")
    barrel(111, 205, 13, silver)
    disk(205, 111, "#fff")
    disk(205, 109, spun(205, false))
    ctx.save()
    ctx.translate(cx, 217)
    ctx.scale(1, ratio)
    for (let i = 0; i < 81; i++) {
      const a = (i - 40) * 0.059
      ctx.fillStyle = "#171717"
      ctx.save()
      ctx.rotate(a)
      ctx.fillRect(-1.2, -140, 2.4, i % 8 === 0 ? 16 : 6)
      ctx.restore()
    }
    ctx.fillRect(-66, -123, 4, 38)
    ctx.restore()
    return
  }
  const dark = layer === "graphite"
  const chalk = layer === "chalk"
  const coat = dark ? black : chalk ? metal(254, [173, 250, 255, 252, 242, 216, 188, 165, 205]) : silver
  barrel(224, 552, 32, black)
  barrel(252, 514, 50, rim)
  barrel(254, 511, 50, coat)
  barrel(251, 496, 22, black)
  barrel(254, 244, 269, rim)
  barrel(254, 246, 265, coat)
  disk(244, 254, "#888")
  disk(244, 249, "#111")
  disk(244, 221, spun(244, true))
  disk(244, 185, "#050505")

  for (let column = -113; column <= 113; column++) {
    const a = (column * Math.PI) / 227
    const x = cx + 254 * Math.sin(a)
    const width = Math.cos(a) * 2.45
    const top = 253 + 254 * ratio * Math.cos(a) + (column % 2 === 0 ? 0 : 3)
    for (const offset of [0.95, 0]) {
      ctx.fillStyle = offset ? "rgb(255 255 255 / 48%)" : chalk ? "#a4a4a4" : dark ? "#030303" : "#181818"
      ctx.beginPath()
      for (let row = 0; row < 42; row++) {
        const y = top + row * 6 + offset
        ctx.moveTo(x + width, y)
        ctx.ellipse(x, y, width, 2.38, 0, 0, full)
      }
      ctx.fill()
    }
  }
  ctx.fillStyle = dark ? "#ccc" : "#1f1f1f"
  for (const [i, h] of [11, 22, 16].entries()) {
    ctx.beginPath()
    ctx.roundRect(cx - 11 + i * 8, 605 - h / 2, 6, h, 3)
    ctx.fill()
  }
}
