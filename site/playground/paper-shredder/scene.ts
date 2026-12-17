import { type C, clamp, sin, W, H, PW, PH, layer, type PathFactory, ver, rect } from "./paint.ts"
import { bench, facade, indicator } from "./machine.ts"
import { sheet, page } from "./paper.ts"
import { cutters } from "./ribbons.ts"

function browserCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  return canvas
}

export function scene(c: C, scale: number, canvas = browserCanvas, path: PathFactory = (data) => new Path2D(data)) {
  const back = bench(layer(canvas, W, H, scale))
  const front = facade(layer(canvas, W, H, scale), path)
  const pages = [0, 1, 2].map((face) => sheet(layer(canvas, PW, PH, scale), face, path))
  const strips = cutters(layer(canvas, W, H, 0.75))
  c.scale(c.canvas.width / W, c.canvas.height / H)
  c.imageSmoothingQuality = "low"
  return (p: number, t: number, speed: number, tilt: number, hover: number, state: string) => {
    const power = clamp(Math.abs(speed) * 1.25)
    const buzz = power * 0.47
    const vx = buzz * (sin(t * 93) + 0.45 * sin(t * 69)),
      vy = buzz * sin(t * 73 + 1.3)
    c.save()
    c.drawImage(back, 0, 0, W, H)
    c.translate(vx, vy)
    const face = p > 0.095 ? 1 : p < 0.095 && speed < -0.01 ? 2 : 0
    page(c, pages[face], Math.min(p, 1) * PH, t, Math.max(-1, Math.min(1, speed)), tilt, hover)
    strips(c, pages[1], p, t, power)
    if (p > 0) {
      rect(c, 77, 374, 278, 18, 0, ver(c, 375, 392, "#1b171270", "#1f191700"))
    }
    c.drawImage(front, 0, 0, W, H)
    indicator(c, state === "reviving" ? 3 : p <= 0 ? 0 : state === "drag" ? 1 : state === "armed" ? 2 : 0, t)
    c.restore()
  }
}
