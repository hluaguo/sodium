export function drawRidgeline(canvas: HTMLCanvasElement | null) {
  const ctx = canvas?.getContext("2d")
  if (!ctx || !canvas) return
  let seed = 19
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const width = 1600
  const height = 620
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
  ctx.fillStyle = "#efefef"
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = "#fff"
  ctx.beginPath()
  ctx.arc(1100, 166, 86, 0, 2 * Math.PI)
  ctx.fill()

  const ridges = [
    [165, 129, 178, 123, 188, 221, 184, 199, 160, 231, 172, 185, 139, 173, 153, 184, 115],
    [110, 156, 100, 173, 196, 258, 238, 266, 286, 235, 263, 230, 174, 181, 110, 126, 85],
    [215, 175, 212, 191, 228, 289, 278, 332, 305, 261, 253, 264, 207, 240, 190, 171, 129],
    [152, 222, 256, 261, 289, 301, 365, 388, 371, 336, 326, 282, 261, 274, 260, 221, 201],
    [230, 258, 292, 339, 336, 382, 407, 421, 425, 392, 366, 310, 328, 310, 310, 270, 246],
    [298, 330, 362, 398, 420, 450, 458, 435, 421, 412, 377, 389, 363, 346, 318, 309, 265],
    [322, 357, 392, 398, 455, 468, 469, 448, 456, 449, 445, 419, 422, 408, 383, 344, 333],
  ]
  const tones = [207, 179, 144, 114, 74, 44, 16]
  for (const [layer, ridge] of ridges.entries()) {
    let profile = ridge
    for (let step = 0; step < 8; step++) {
      const amount = (layer < 3 ? 64 : 32) * 0.6 ** step
      profile = profile.flatMap((y, i) =>
        i === profile.length - 1 ? [y] : [y, (y + profile[i + 1]) / 2 + (random() - 0.5) * amount],
      )
    }
    const tone = tones[layer]
    const gray = `rgb(${tone} ${tone} ${tone})`
    const mist = ctx.createLinearGradient(0, Math.min(...ridge), 0, Math.max(...ridge) + 40)
    mist.addColorStop(0, gray)
    mist.addColorStop(1, layer === ridges.length - 1 ? gray : `rgb(${tone + 46} ${tone + 46} ${tone + 46})`)
    ctx.fillStyle = mist
    ctx.beginPath()
    ctx.moveTo(0, height)
    for (const [i, y] of profile.entries()) {
      const x = (width * i) / (profile.length - 1)
      ctx.lineTo(x, y)
      if (layer < 3 || random() > 0.34) continue
      const size = (layer - 2) ** 2 * (0.25 + 1.65 * random())
      ctx.lineTo(x - size * 0.12, y)
      for (let branch = 1; branch <= 5; branch++) {
        ctx.lineTo(x - size * (6 - branch) * 0.025, y - size * (branch - 1) * 0.2)
        ctx.lineTo(x, y - size * branch * 0.2)
      }
      ctx.lineTo(x + size * 0.14, y)
    }
    ctx.lineTo(width, height)
    ctx.fill()
  }
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < frame.data.length; i += 4) {
    const grain = (random() - 0.5) * (frame.data[i] === 239 ? 6 : 26)
    frame.data[i] += grain
    frame.data[i + 1] = frame.data[i + 2] = frame.data[i]
  }
  ctx.putImageData(frame, 0, 0)
}
