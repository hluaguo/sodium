import { type C, type Surface, bean, put, cast } from "./draw.ts"
import { bakedParts } from "./bake.ts"
import { face, keycap, pom, hat } from "./icing.ts"
export type Pose = {
  x: number
  y: number
  s: number
  angle: number
  run: number
  stride: number
  done: boolean
  mode: Parameters<typeof face>[1]
  press: number
  open: number
  dx: number
  dy: number
  blink: number
  tilt: number
  ears: number
}
export function makeActor(d: Surface) {
  const { head, foot, hand, torso } = bakedParts(d),
    cap = hat(d),
    ball = pom(d),
    keys = [keycap(d, false), keycap(d, true)]
  return (c: C, p: Pose) => {
    c.save()
    c.translate(p.x, p.y)
    c.scale(p.s, p.s)
    c.rotate(p.angle)
    for (const sign of [-1, 1]) {
      const s = sign * p.stride
      c.save()
      c.translate(35 * sign, 125 + Math.abs(s) * 2)
      c.rotate(-sign * (0.27 + 0.25 * p.run + s * 0.71) + p.angle * 0.25)
      c.scale(sign * (1 - 0.16 * Math.abs(s)), 1 - 0.16 * Math.max(0, s) - 0.015 * p.run)
      put(c, foot)
      c.restore()
    }
    put(c, torso)
    c.save()
    c.translate(0, 52)
    c.rotate(p.tilt)
    c.translate(0, -52)
    put(c, head)
    face(c, p.mode, p.dx, p.dy, p.blink, p.open)
    put(c, cap)
    c.save()
    c.translate(84, -58)
    c.rotate(p.ears)
    c.translate(6, 13)
    put(c, ball)
    c.restore()
    c.restore()
    c.save()
    c.translate(0, 101 + p.press * 5)
    c.scale(1 - p.press * 0.06, 1 - p.press * 0.09)
    put(c, keys[Number(p.done)])
    for (const sign of [-1, 1]) {
      c.save()
      c.translate(sign * 106, 2 + sign * p.stride * 4)
      c.scale(sign * 0.78, 0.82)
      c.rotate(0.16 + p.press * 0.2)
      cast(c, 4, 1, 3, "#41120777")
      put(c, hand)
      c.restore()
    }
    c.restore()
    bean(c, 0, 144, 6.2, "#ffa38a", "#e32115", "#861c0b")
    c.restore()
  }
}
