export function drawTraceField(canvas: HTMLCanvasElement | null) {
  const ctx = canvas?.getContext("2d")
  if (!canvas || !ctx) return
  const plane = Number(canvas.dataset.plane)
  let seed = 137 + plane
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const turn = Math.PI * 2
  const scatter = () => random() + random() + random() - 1.5
  ctx.setTransform(canvas.width / 1200, 0, 0, canvas.height / 1200, canvas.width / 2, canvas.height / 2)
  ctx.clearRect(-600, -600, 1200, 1200)
  ctx.fillStyle = "#fff"
  ctx.strokeStyle = "#fff"

  const ring = (radius: number, angle: number, length: number, width: number, alpha: number) => {
    ctx.beginPath()
    ctx.arc(0, 0, radius, angle, angle + length)
    ctx.globalAlpha = alpha
    ctx.lineWidth = width
    ctx.stroke()
  }
  if (plane === 0) {
    for (let i = 0; i < 3700; i++) {
      const x = scatter() * 430
      const y = scatter() * 430
      const size = 0.65 + random() ** 6 * 2.5
      ctx.globalAlpha = Math.max(0, 1 - Math.hypot(x, y) / 580) * random()
      ctx.fillRect(x, y, size, size)
    }
    for (let i = 0; i < 140; i++) {
      const radius = 264 + scatter() * 188
      ring(radius, random() * turn, 0.08 + random() * 1.65, 0.8, random() * 0.34)
    }
    return
  }
  const outer = plane === 1
  const loops = outer ? 52 : 29
  for (let band = 0; band < loops; band++) {
    const t = band / loops
    const offset = random() * turn
    const spread = random() ** 2
    for (let i = 0; i < 470; i++) {
      const a = (i / 470) * turn + 0.002 * scatter()
      const wave = Math.sin(3 * a + t * turn) * Math.cos(a + 1.8 * t)
      const radius = (outer ? 281 + t * 49 : 206 + t * 105) + wave * (outer ? 96 : 49) + scatter() * spread * 88
      const angle = a + (outer ? t * 0.72 : -t * 0.4)
      const size = 0.8 + random() ** 4 * 2.8
      ctx.globalAlpha = (0.18 + 0.8 * Math.cos(a + offset) ** 2) * (1 - 0.6 * spread)
      ctx.fillRect(Math.cos(angle) * radius, Math.sin(angle) * radius, size, size)
    }
  }
  for (let i = 0; i < 14; i++) {
    const radius = (outer ? 415 : 192) + scatter() * 60
    const angle = random() * turn
    ring(radius, angle - 0.9, 0.9, 1, 0.28)
    ring(radius, angle - 0.16, 0.16, 1.5, 0.95)
    ctx.beginPath()
    ctx.arc(radius * Math.cos(angle), radius * Math.sin(angle), 3 + random() * 3.5, 0, turn)
    ctx.fill()
  }
}
