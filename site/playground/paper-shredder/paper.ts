import {
  type C,
  CX,
  SLOT,
  PH,
  PW,
  linear,
  type PathFactory,
  grain,
  hor,
  ver,
  rect,
  oval,
  line,
  type,
  clamp,
  cos,
  sin,
  cast,
  sans,
  mono,
} from "./paint.ts"
const ink = "#191917",
  tomato = "#ff5121"
function doodle(c: C, state: number, path: PathFactory) {
  function draw(d: string, w = 2, fill: string | CanvasGradient = "", color = ink) {
    const p = path(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (w) {
      c.strokeStyle = color
      c.lineJoin = "round"
      c.lineCap = "round"
      c.lineWidth = w
      c.stroke(p)
    }
  }

  c.save()
  c.translate(122, 130)
  c.rotate(-0.075)
  oval(c, 0, 0, 45, 45, tomato)
  c.save()
  c.beginPath()
  c.arc(0, 0, 45, 0, Math.PI * 2)
  c.clip()
  for (let i = -18; i < 17; i++)
    for (let j = 0; j < 9; j++)
      oval(c, i * 3 + (j % 2) * 1.5, 44 - j * 2.8, 1.35 - j * 0.14, 1.35 - j * 0.14, "#b1301866")
  c.restore()
  if (state === 0) {
    draw("M-30 -10Q-22 -14 -12 -10 M3 -10Q12 -13 21 -9", 2.8)
    for (let i = 0; i < 2; i++) {
      const x = i ? 12 : -20
      c.save()
      c.translate(x, 0)
      draw("M-10 -3 Q-10 9 0 9 Q10 9 10 -3Z", 2.5, "#fffbeb")
      oval(c, 0, 1.3, 4.6, 5.4, ink)
      draw("M-12 -3Q-2 -4 12 -3", 3.1)
      draw("M-6 12Q0 14 6 12", 1.65)
      c.restore()
    }
    draw("M-13 25 Q-4 17 6 24", 3)
  } else {
    for (let i = 0; i < 2; i++) {
      const x = i ? 10 : -17
      oval(c, x, -4, 11.25, 15.25, ink)
      oval(c, x, -4, 9.1, 13, "#fff9e9")
      oval(c, x + 1, state === 1 ? 1 : -6, 4.8, 7, ink)
      oval(c, x + 2.6, state === 1 ? -1 : -8, 1.5, 1.8, "white")
      draw(i ? "M6 -25 Q13 -29 19 -24" : "M-25 -23 Q-20 -28 -13 -24", 2.8)
    }
    oval(c, -3, 22, 6.9, state === 1 ? 9.7 : 5, ink)
    draw("M-7 26 Q-4 22 1 26 Q-3 31 -7 26", 0, "#ffb195")
  }
  c.translate(24, 15)
  c.rotate(0.21)
  draw("M20 0 Q34 -5 33 5 Q32 15 18 13", 3, "#fffbee")
  draw("M23 4 Q29 2 28 5 Q27 8 22 8", 1.5, tomato)
  draw("M-7 -5 Q-7 13 -1 19 Q8 23 18 19 Q24 13 24 -5Z", 2.5, "#fffcef")
  oval(c, 8.5, -4.5, 16.4, 4.8, ink)
  oval(c, 8.5, -4.9, 13.8, 2.7, "#fff6dd")
  oval(c, 9, -4, 12.6, 2, ink)
  draw("M1 -14 C-5 -22 8 -21 2 -31 M11 -13 C6 -21 18 -21 11 -34", 2.3)
  c.restore()
  if (!state) {
    c.save()
    c.translate(55, 130)
    c.rotate(-0.22)
    type(c, "Z", -4, 0, "900 17px " + sans, ink)
    type(c, "Z", -12, -15, "900 12px " + sans, ink)
    type(c, "Z", -20, -26, "900 9px " + sans, ink)
    c.restore()
  } else {
    draw("M65 130l-15 2 M65 121l-13 -6 M70 114l-7 -11 M188 113l11 -10 M190 122l12 -1", 3)
  }
}
export function sheet(c: C, state: number, path: PathFactory) {
  rect(c, 0, 0, PW, PH, 0, linear(c, 0, 0, 230, 214, ["#fffef9", "#f8f8f0", "#f4f4eb"]))
  for (let y = 6; y < PH - 5; y += 7) for (let x = 6; x < PW - 5; x += 7) oval(c, x, y, 0.47, 0.47, "#8279682c")
  rect(c, 16, 14, 14, 13, 2, "#fbfaf5", ink, 1.6)
  line(c, 16, 18, 30, 18, 1.5, ink)
  line(c, 19.5, 12, 19.5, 16, 1.7, ink)
  line(c, 26.5, 12, 26.5, 16, 1.7, ink)
  rect(c, 19.1, 20.5, 3.5, 3.5, 0.4, tomato)
  type(c, "CALENDAR", 36, 25, "670 11.1px " + mono, ink, "left", 0.2)
  type(c, "09:00 — 10:00", 219, 25, "660 11.4px " + mono, ink, "right", -0.34)
  line(c, 15, 34, 231, 34, 1.45, ink)
  type(c, "Monday sync", 124, 71, '825 34.4px "Archivo Variable", ' + sans, ink, "center", -1.65)
  doodle(c, state, path)
  c.setLineDash([3, 2.5])
  line(c, 0, 184, PW, 184, 1, "#64635a")
  c.setLineDash([])
  let x = 16
  for (const n of [
    1, 2, 1, 3, 1, 1, 2, 1, 1, 2, 3, 2, 1, 1, 4, 2, 1, 1, 1, 2, 1, 2, 1, 1, 1, 3, 1, 2, 3, 1, 2, 1, 1, 2, 3, 1, 1, 3, 1,
    1, 1, 2, 1, 1, 1, 3, 2, 1, 1, 2, 1, 2, 1, 2, 3, 1, 1, 2, 1, 1, 1, 1, 1, 1,
  ]) {
    if (x < 119) rect(c, x, 193, n * 0.85, 17.5, 0, ink)
    x += n * 0.85 + 1.18
  }
  c.save()
  c.translate(192, 202)
  c.rotate(-0.042)
  rect(c, -39, -10, 78, 20, 3, "#fff2e3", tomato, 1.5)
  type(c, "WEEKLY", 0, 4.45, "800 12.6px " + mono, tomato, "center", 1.5)
  c.restore()
  rect(
    c,
    0,
    0,
    PW,
    PH,
    0,
    hor(
      c,
      0,
      PW,
      "#e1dfd65c",
      [0.022, "#ffffff40"],
      [0.25, "#ffffff08"],
      [0.49, "#aaa9a708"],
      [0.79, "#dedacb16"],
      [0.979, "#fffff724"],
      "#bcbab337",
    ),
  )
  grain(c, 6.7)
  c.save()
  c.beginPath()
  c.moveTo(PW - 23, 0)
  c.lineTo(PW, 22)
  c.lineTo(PW + 1, -2)
  c.closePath()
  c.clip()
  c.clearRect(PW - 24, -1, 26, 24)
  c.restore()
  c.save()
  cast(c, 2, 0.5, 1.1, "#36291960")
  c.fillStyle = linear(c, 225, 21, 238, 5, ["#bcbab2", "#e1e1d9", "#fffefa"])
  c.fill(path("M225 0L248 22L227 21Z"))
  c.restore()
  c.globalCompositeOperation = "destination-out"
  oval(c, 0, 184, 3.6, 3.6, "black")
  oval(c, PW, 184, 3.6, 3.6, "black")
  c.globalCompositeOperation = "source-over"
  return c.canvas
}
export function page(
  c: C,
  img: HTMLCanvasElement,
  f: number,
  t: number,
  velocity: number,
  tilt: number,
  hover: number,
) {
  const height = PH - f
  if (height < 0.15) return
  const turn = tilt * 0.024,
    lean = clamp(height / PH)
  c.save()
  c.beginPath()
  c.rect(0, 0, 432, SLOT + 0.4)
  c.clip()
  c.translate(CX, SLOT)
  c.rotate(turn)
  c.save()
  cast(c, 5 + 6 * lean + hover * 5, 2.3 + hover * 2, 1 + hover * 5, "#1e1b1845")
  c.drawImage(img, -PW / 2, -height, PW, PH)
  c.restore()
  const band = 2,
    flex = velocity * lean
  for (let j = 0; j < height; j += band) {
    const k = 1 - j / height,
      bow = flex * k * k,
      dx = bow * 1.9 * sin(j * 0.041 + t * 13),
      dy = bow * 1.12 * cos(j * 0.042 + t * 18)
    c.drawImage(
      img,
      0,
      (j * img.height) / PH,
      img.width,
      ((band + 0.44) * img.height) / PH,
      -PW / 2 + dx,
      -height + j + dy,
      PW,
      band + 0.56,
    )
  }
  const a = 0.075 + clamp(Math.abs(velocity)) * 0.09
  rect(
    c,
    -PW / 2,
    -height,
    PW,
    height,
    0,
    ver(c, -height, 0, "#ffffff14", [0.38, "#ffffff00"], [0.76, "#c4c3bb0a"], "#aea99e12"),
  )
  rect(
    c,
    -PW / 2,
    -Math.min(32, height),
    PW,
    Math.min(32, height),
    0,
    ver(c, -32, 0, "#211b1500", [0.62, "#211a1615"], [0.9, "#19130d39"], "#17110c7d"),
  )
  if (height > 48) {
    c.globalAlpha = a * 0.5
    const y = -height * 0.49 + sin(t * 16) * flex * 8
    rect(c, -PW / 2, y - 31, PW, 62, 0, ver(c, y - 31, y + 31, "#fffbeb00", "#fdfaf3", "#574c42", "#54443300"))
  }
  c.restore()
}
