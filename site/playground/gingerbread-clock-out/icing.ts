import {
  type C,
  type Surface,
  sprite,
  bean,
  cast,
  grad,
  line,
  noise,
  oval,
  path,
  pill,
  radial,
  rand,
  sans,
  stroke,
  uncast,
  lettering,
  ui,
  TAU,
  cos,
  sin,
} from "./draw.ts"
function fluff(c: C, x: number, y: number, r: number) {
  const ran = rand(456)
  oval(c, x, y + 1.5, r * 1.06, r * 1.02, "#ac561b")
  oval(c, x, y, r, r, radial(c, x - r * 0.36, y - r * 0.48, r * 1.64, "#fff", "#fff7e3", "#f5ddb2", "#cf9355"))
  for (let i = 0; i < 250; i++) {
    const a = ran() * TAU,
      j = r * ran() ** 0.5
    oval(c, x + cos(a) * j, y + sin(a) * j, ran() * 1.5, ran() * 1.5, ran() > 0.3 ? "#fff9e978" : "#f4d9a937")
  }
}
export const hat = (d: Surface) =>
  sprite(d, -111, -132, 247, 149, (c) => {
    c.save()
    c.rotate(-0.14)
    const crown =
      "M-71 -38 C-73 -80 -47 -118 -1 -114 C34 -112 70 -100 94 -48 Q92 -35 64 -40 C57 -53 49 -60 41 -62 L62 -35Z"
    cast(c, 6, 0.5, 5, "#77220d88")
    path(c, crown, grad(c, -8, -121, -12, -34, "#ff8062", "#fc392a", "#e82020", "#aa0e18"), "#ab1611", 2.7)
    uncast(c)
    stroke(c, "M-61 -67 Q-45 -116 -1 -109", 4, "#ff9484")
    stroke(c, "M-44 -94 Q-31 -104 -16 -105", 2.3, "#ffe2b4")
    path(
      c,
      "M63 -45 Q49 -63 24 -83 Q35 -69 40 -55 L39 -39Z",
      grad(c, 50, -66, 37, -52, "#940515", "#d11917", "#d9191400"),
    )
    stroke(c, "M72 -67 Q59 -80 51 -83", 2, "#ffae81ad")
    const trim =
      "M-79 -49 Q-76 -69 -52 -68 Q-44 -77 -25 -72 Q-13 -79 4 -74 Q23 -78 33 -69 Q60 -69 68 -55 C84 -51 81 -22 61 -23 Q49 -18 36 -30 Q19 -26 8 -35 Q-1 -30 -18 -33 Q-28 -26 -44 -29 Q-63 -16 -73 -30 Q-84 -35 -79 -49Z"
    cast(c, 4, 0.8, 4, "#621c08a3")
    path(c, trim, grad(c, 0, -77, 0, -21, "#fffbe8", "#fffefd", "#fffaed", "#f6dfb9", "#c07b45"), "#a75121", 1.05)
    uncast(c)
    stroke(
      c,
      "M-72 -46 Q-70 -62 -53 -62 Q-43 -70 -26 -66 Q-14 -73 -1 -68 Q19 -72 29 -64 Q51 -64 60 -52",
      4.2,
      "#ffffff",
    )
    const r = rand(84)
    c.save()
    c.clip(c.makePath(trim))
    for (let i = 0; i < 650; i++)
      oval(c, -80 + r() * 155, -72 + r() * 48, r() * 1.2, r(), r() > 0.31 ? "#ffffffb2" : "#e79b382a")
    c.restore()
    c.restore()
    noise(c, 8)
  })
export const pom = (d: Surface) =>
  sprite(d, -23, -23, 46, 46, (c) => {
    fluff(c, 0, 0, 18)
    noise(c, 10)
  })
const pine = "#005232"
export const keycap = (d: Surface, done: boolean) =>
  sprite(d, -120, -50, 240, 105, (c) => {
    cast(c, 7, 2, 7, "#51200682")
    pill(c, -105, -35, 210, 75, 27, "#063825")
    uncast(c)
    pill(c, -105, -35, 210, 73, 27, grad(c, 0, -35, 0, 42, "#197650", "#00773f", "#015333", "#013522"), "#043820", 1.7)
    pill(
      c,
      -105,
      -37,
      210,
      68,
      26,
      grad(c, -6, -37, 0, 31, "#6ad898", "#00aa67", "#059157", "#00724b", "#005333"),
      "#065c33",
      1.2,
    )
    pill(c, -102, -35, 204, 62, 23, grad(c, -60, -34, -20, 65, "#46bd79", "#009b5e", "#008254", "#007047", "#0b9168"))
    pill(c, -100, -33, 200, 58, 21, "#ffffff00", "#ace2aa9a", 1.65)
    stroke(c, "M-96 -21 Q-90 -33 -74 -32 L69 -32 Q82 -32 87 -29", 2.5, "#fffff49c")
    stroke(c, "M-90 -28 Q-87 -31 -75 -31", 2.6, "#ffffee")
    stroke(c, "M-75 28 L65 28 Q82 29 91 20", 1.7, "#28ca9480")
    c.save()
    c.translate(0, -3)
    cast(c, 1.5, 0.3, 2.2, "#003c25b5")
    const white = "#fff9e7",
      txt = done ? "Off duty" : "Clock out"
    c.save()
    c.translate(-59, 0)
    if (done) stroke(c, "M-10 1L-3 8L12 -9", 5, white)
    else {
      stroke(c, "M-2 -12 H-10 Q-13 -12 -13 -9 V9 Q-13 12 -10 12 H-2", 3.6, white)
      stroke(c, "M-4 0 H13 M6 -7 L13 0 L6 7", 3.6, white)
    }
    c.restore()
    lettering(c, txt, 18, 9.4, "790 25px " + sans, white, -1.12, "center", 0.42)
    c.restore()
    noise(c, 5)
  })
type Mood = "smile" | "run" | "gasp" | "bite" | "happy"
const cocoa = "#461810"
export function face(c: C, mode: Mood, dx: number, dy: number, blink: number, open: number) {
  c.save()
  c.translate(0, 7)
  const gasp = mode === "gasp",
    yum = mode === "bite",
    good = mode === "happy",
    run = mode === "run"
  for (const flip of [-1, 1]) {
    c.save()
    c.scale(flip, 1)
    oval(c, 44, 14, 14, 9, radial(c, 43, 12, 15, "#ff937a", "#fa5f4f", "#fc654782"))
    for (let j = 0; j < 3; j++) line(c, 38 + j * 5, 15, 40 + j * 5, 12, 1.45, "#ffcfab")
    const xf = 31 + dx * flip,
      yf = -3 + dy
    if (yum || good || blink > 0.85) {
      const p = yum ? "M23 -11 L38 -3 L24 2" : "M21 -2 Q31 -16 41 -2"
      stroke(c, p, 5.25, cocoa)
    } else {
      c.save()
      c.translate(xf, yf)
      c.scale(gasp ? 1.08 : 1, (1 - 0.85 * blink) * (gasp ? 1.2 : 1))
      bean(c, 0, 0, 10, "#703326", "#310d09", "#1e0704")
      oval(c, -3.25 * flip, -3.85, 3.1, 3.1, "#fffff4")
      oval(c, 3.65 * flip, 2.3, 1.3, 1.4, "#fff6cb")
      c.restore()
    }
    if (gasp || run) {
      c.save()
      c.translate(29, -21 + (run ? 3 : 0))
      c.rotate(gasp ? 0.34 : run ? -0.33 : 0)
      stroke(c, "M-6 -1 Q0 -4 7 -1", 3.6, cocoa)
      c.restore()
    }
    c.restore()
  }
  if (gasp) {
    oval(c, 0, 17, 8, 10, cocoa)
    oval(c, 0.2, 22, 4.5, 2.65, "#f87964")
  } else if (yum) {
    const r = open
    if (r > 0.25) {
      c.save()
      c.translate(0, 20)
      c.scale(1, 0.32 + 0.7 * r)
      oval(c, 0, 0, 15 + 8 * r, 18, cocoa)
      oval(c, 0, 10, 12, 6, "#f56857")
      c.restore()
    } else stroke(c, "M-10 17Q0 19 10 17", 4.5, cocoa)
  } else if (good) {
    stroke(c, "M-14 13 Q0 32 14 13", 5, cocoa)
    c.save()
    c.translate(8, 19)
    c.rotate(-0.46)
    path(c, "M-5 0 L-4 6 Q2 15 8 6 L8 -2Z", "#f5615f", cocoa, 1.8)
    line(c, 1, 0, 1, 5, 1.25, "#b13337")
    c.restore()
  } else {
    const grin = run ? "M-21 9 Q-11 15 22 6 C18 32 -12 38 -21 9Z" : "M-18 11 Q-1 16 18 11 C15 33 -13 34 -18 11Z"
    path(c, grin, cocoa, cocoa, 2.5)
    c.save()
    c.clip(c.makePath(grin))
    oval(c, 1, 28, 12, 9, "#ff7263")
    c.restore()
  }
  c.restore()
}
export function santa(c: C, x: number, y: number, r: number) {
  c.save()
  c.translate(x, y)
  c.scale(r / 32, r / 32)
  oval(c, 0, 0, 32, 32, grad(c, 0, -32, 0, 32, "#50b68b", pine))
  c.beginPath()
  c.arc(0, 0, 32, 0, TAU)
  c.clip()
  oval(c, 0, 37, 28, 20, "#d32722")
  oval(c, 0, 7, 24, 24, "#fff4d5")
  oval(c, 0, 1, 21, 19, "#f8b278")
  path(c, "M-21 -9Q-20 -44 16 -26Q26 -21 28 -14Q19 -19 16 -13L22 -5Z", "#ef302b")
  fluff(c, 25, -9, 4.3)
  pill(c, -24, -16, 47, 10, 5, "#fff9e9")
  for (const k of [-1, 1]) {
    oval(c, k * 9, 0, 2.2, 3, cocoa)
    oval(c, k * 14, 5, 4.8, 2.8, "#ed7570")
    oval(c, k * 8, 10, 11, 5.3, "#fffbeb", k * 0.25)
  }
  oval(c, 0, 5, 5.4, 4.1, "#de5140")
  path(c, "M-4 15 Q0 22 4 15Z", cocoa)
  c.restore()
}
export const notification = (d: Surface) =>
  sprite(d, 0, -48, 362, 96, (c) => {
    pill(c, 1, -46, 360, 92, 26, "#e3c0a0")
    pill(c, 1, -48, 360, 92, 26, grad(c, 0, -48, 0, 48, "#fffef3", "#fff3de"))
    santa(c, 47, -2, 30)
    lettering(c, "Santa", 91, -9, "730 17px " + ui, "#615347", -0.28, "left")
    lettering(c, "now", 337, -10, "560 14px " + ui, "#846e60", -0.12, "right")
    lettering(c, "One quick change…", 90, 22, "750 24px " + ui, "#2f1610", -0.9, "left")
    noise(c, 4)
  })
