import {
  type C,
  type PathFactory,
  W,
  H,
  ver,
  hor,
  oval,
  line,
  glow,
  linear,
  grain,
  cast,
  rect,
  sans,
  type,
  sin,
} from "./paint.ts"

function housing(c: C, upper: boolean) {
  const x = 29,
    y = 266
  c.beginPath()
  c.moveTo(x + 31, y)
  c.lineTo(372, y)
  c.bezierCurveTo(385, y, 390, 269, 394, 279)
  c.lineTo(401, 298)
  c.quadraticCurveTo(403, 304, 403, 312)
  c.lineTo(403, upper ? 325 : 352)
  c.quadraticCurveTo(403, upper ? 338 : 377, upper ? 384 : 379, upper ? 338 : 377)
  c.lineTo(53, upper ? 338 : 377)
  c.quadraticCurveTo(29, upper ? 338 : 377, 29, upper ? 325 : 352)
  c.lineTo(29, 312)
  c.quadraticCurveTo(29, 303, 32, 296)
  c.lineTo(38, 279)
  c.bezierCurveTo(42, 269, 47, 266, 60, 266)
  c.closePath()
}
function metal(c: C, x: number, y: number, r: number) {
  const g = c.createRadialGradient(x - 1, y - 1, 0, x, y, r)
  g.addColorStop(0, "#767573")
  g.addColorStop(0.65, "#8f8f86")
  g.addColorStop(1, "#cac8bf")
  oval(c, x, y + 0.6, r + 0.5, r + 0.5, "#faffefcc")
  oval(c, x, y, r + 0.4, r + 0.4, "#4e504e")
  oval(c, x, y, r, r, g)
  c.save()
  c.translate(x, y)
  c.rotate(x > 200 ? -0.8 : 0.35)
  rect(c, -r * 0.68, -0.36, r * 1.36, 1.2, 0.5, "#474745")
  line(c, -r * 0.67, 0.8, r * 0.6, 0.8, 0.42, "#f9fbeb")
  c.restore()
}
export function bench(c: C) {
  rect(c, 0, 0, W, H, 0, linear(c, 36, -12, 376, 642, ["#ecece8", "#dcdcd7", "#c5c6c3", "#b6b7b4"]))
  glow(c, 108, 137, 370, 367, "#ffffff7e")
  glow(c, 238, 535, 290, 195, "#e5e4de6a")
  for (const [blur, x, y, col] of [
    [24, 4, 30, "#2b251c4a"],
    [9, 1, 12, "#22191154"],
    [3, 1, 6, "#231d1c57"],
  ] as const) {
    c.save()
    cast(c, blur, x, y, col)
    rect(c, 33, 299, 366, 80, 23, "#68675f")
    c.restore()
  }
  rect(c, 48, 365, 336, 18, 9, hor(c, 48, 384, "#282625", "#494944", "#161619", "#222223", "#161617"))
  rect(c, 63, 368, 306, 17, 7, ver(c, 368, 385, "#050506", "#242329", "#08090b"))
  for (let i = 0; i <= 51; i++) rect(c, 75 + i * 5.5, 373, 2, 10, 1, "#000000")
  housing(c, false)
  c.fillStyle = hor(
    c,
    29,
    403,
    "#858481",
    [0.02, "#bbbcb7"],
    [0.06, "#dcded4"],
    [0.55, "#c6c5bb"],
    [0.96, "#abaca8"],
    [0.989, "#888983"],
    "#565956",
  )
  c.fill()
  rect(c, 38, 273, 356, 43, 19, "#d1d2c7")
  housing(c, true)
  c.fillStyle = linear(c, 93, 252, 113, 325, [
    "#ffffff",
    [0.24, "#f9f9f3"],
    [0.6, "#e7e8e3"],
    [0.78, "#d8d9d5"],
    "#b3b4aa",
  ])
  c.fill()
  c.save()
  c.clip()
  rect(
    c,
    29,
    266,
    375,
    72,
    0,
    hor(
      c,
      29,
      404,
      "#ffffff82",
      [0.053, "#ffffff5e"],
      [0.1, "#ffffff03"],
      [0.91, "#53544f0b"],
      [0.97, "#514f4b33"],
      "#21212163",
    ),
  )
  c.restore()
  rect(c, 58, 278.6, 316, 26.7, 12, ver(c, 279, 305, "#a4a5a0", "#dadcd3", "#ffffff"))
  rect(c, 59.4, 279.5, 313.2, 24.5, 11, ver(c, 279, 304, "#777875", "#8d8d86", "#aaa9a4", "#dedfd6"))
  rect(c, 64.8, 283.8, 302.4, 15, 7.4, ver(c, 284, 299, "#080909", "#19191a", "#3a3b38", "#111112"))
  rect(c, 68, 287.4, 296, 9, 4.4, "#060708")
  for (let i = 0; i < 88; i++) {
    rect(c, 74 + i * 3.25, 287, 2.5, 9, 1, ver(c, 287, 296, "#070809", "#5a5954", "#131312", "#0c0c0b"))
  }
  rect(c, 69, 290, 294, 6, 2, "#060608cd")
  for (let j = 0; j < 2; j++) {
    const x = j === 0 ? 49 : 383
    c.fillStyle = "#797a73"
    c.beginPath()
    c.moveTo(x - 3, 288)
    c.lineTo(x + 3, 288)
    c.lineTo(x, 292)
    c.fill()
  }
  grain(c, 4.8)
  return c.canvas
}
function icon(c: C, path: PathFactory) {
  c.save()
  c.translate(56, 324)
  c.scale(0.86, 0.86)
  c.fillStyle = "#242524"
  c.fill(
    path(
      "M25.6 4A1.9 1.9 0 0 1 25.6 7.8H9.5A1.7 1.7 0 0 0 9.5 11.2H19.8A1.9 1.9 0 0 1 19.8 15H9.5A5.5 5.5 0 0 1 9.5 4H25.6Z M6.4 28A1.9 1.9 0 0 1 6.4 24.2H22.5A1.7 1.7 0 0 0 22.5 20.8H12.2A1.9 1.9 0 0 1 12.2 17H22.5A5.5 5.5 0 0 1 22.5 28H6.4Z",
    ),
  )
  oval(c, 25.6, 13.1, 2.2, 2.2, "#f75424")
  c.restore()
  type(c, "Sodium", 87, 344, "710 18.5px " + sans, "#252622", "left", -0.83)
}
export function facade(c: C, path: PathFactory) {
  rect(c, 64, 293, 304, 9, 4, ver(c, 293, 303, "#0a0b0a", "#444541", "#a6a6a0"))
  rect(c, 62, 296.2, 308, 11, 5, ver(c, 296.2, 307, "#74736f", "#deded8", "#ffffff", "#dbdcd6"))
  line(c, 69, 297, 363, 297, 0.55, "#383835")
  rect(c, 53, 303, 326, 12, 4, hor(c, 53, 379, "#edece6", "#e0e1db", "#cacac4"))
  rect(
    c,
    29,
    304,
    374,
    72,
    [13, 13, 23, 23],
    hor(
      c,
      29,
      403,
      "#afafa8",
      [0.013, "#e2e2dd"],
      [0.05, "#f5f5ed"],
      [0.116, "#e9e9e1"],
      [0.69, "#d7d8d2"],
      [0.948, "#c6c7c1"],
      [0.982, "#b4b4ae"],
      "#858783",
    ),
  )
  rect(
    c,
    29,
    304,
    374,
    72,
    [13, 13, 23, 23],
    ver(
      c,
      304,
      376,
      "#ffffffdb",
      [0.05, "#fefefbb0"],
      [0.1, "#ffffff37"],
      [0.28, "#a9a9a20e"],
      [0.68, "#59574f0d"],
      [0.88, "#46494134"],
      [0.96, "#43413f68"],
      "#27251f83",
    ),
  )
  line(c, 42, 312, 390, 312, 0.8, "#6a696336")
  line(c, 42, 312.9, 390, 312.9, 0.7, "#ffffffa0")
  line(c, 47, 364.4, 385, 364.4, 0.72, "#ffffff8c")
  line(c, 47, 365.2, 385, 365.2, 0.7, "#59574e59")
  metal(c, 42.5, 338, 2.65)
  metal(c, 389.5, 338, 2.65)
  icon(c, path)
  for (let i = 0; i < 13; i++) {
    const x = 174 + i * 5.34
    rect(c, x - 0.5, 326.4, 3.75, 25, 2, "#fffffbab")
    rect(c, x, 326, 3, 24.2, 1.5, hor(c, x, x + 3, "#9a9d93", "#272822", "#40423e", "#77786e"))
    rect(c, x + 0.5, 327, 1.85, 20.7, 0.94, "#1f1e1d")
  }
  oval(c, 263, 339, 6, 6, "#fffee3b5")
  oval(c, 263, 338, 5.55, 5.55, "#787b73")
  oval(c, 263, 338, 4.9, 4.9, "#252625")
  rect(c, 278, 315.2, 98.5, 47.8, 12, ver(c, 315, 363, "#73736f", "#ddddda", "#ffffff"))
  rect(c, 279, 316.3, 96.5, 45.6, 11, ver(c, 315, 363, "#1d1e1c", "#23221f", "#474641", "#777773"))
  rect(c, 281, 318.5, 92.5, 42, 9.4, "#151614")
  grain(c, 5.6, 932)
  return c.canvas
}
export function indicator(c: C, mode: number, t: number) {
  const col = mode === 0 ? "#72b077" : mode === 1 ? "#ff9430" : mode === 2 ? "#ff4416" : "#85d5f3"
  const a = mode === 0 ? 0.28 : 0.9 + 0.1 * sin(33 * t)
  c.save()
  c.globalAlpha = a
  glow(c, 263, 338, 12, 12, col + "b3")
  c.restore()
  oval(c, 263, 338, 3.7, 3.7, col)
  oval(c, 262, 336.5, 1.7, 0.87, "#ffffffac")
}
