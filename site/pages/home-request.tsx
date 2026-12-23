import { createSignal, onSettled } from "solid-js"
import poster from "../../frames/kit/library/posters/wall-switch.webp"
import { paint, type Motion } from "../../frames/kit/shared/frame"
import { filmFonts } from "../lib/film-fonts"
import { joinJourney, travelling } from "../lib/journey"
import { ArrowRightIcon } from "../lib/icons"
import {
  between,
  clamp,
  coverInto,
  createScene,
  fitCanvas,
  follow,
  glide,
  layer,
  mix,
  scrollRest,
  settle,
  spring,
  tokens,
} from "../lib/scene"
import "./home-request.css"

type Spot = [x: number, y: number]
const request = "Make the switch spring."
const beats = { type: 0.03, sent: 0.17, plot: 0.3, bent: 0.45, thrown: 0.61, film: 0.73, cut: 0.97 }
const bezier = (a: number, b: number, c: number, d: number, u: number) =>
  (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c + u ** 3 * d
const lob = (from: Spot, to: Spot, u: number, height: number): Spot => [
  mix(from[0], to[0], u),
  mix(from[1], to[1], u) - height * Math.sin(Math.PI * u),
]

export function HomeRequest() {
  let track!: HTMLElement
  let view!: HTMLDivElement
  let canvas!: HTMLCanvasElement
  let title!: HTMLHeadingElement
  const [done, setDone] = createSignal(false)
  onSettled(() => {
    const screen = layer(1600, 900)
    const film = screen.getContext("2d")!
    const still = new Image()
    let pen: CanvasRenderingContext2D
    let motion: Motion | undefined
    let shown = -1
    let progress = 0
    let live = true
    let color = tokens(view, ["--sd-fg", "--site-canvas", "--site-line", "--site-signal", "--site-well"])
    let rows: { text: string; from: number; ends: number[] }[] = []
    let words = { x: 0, y: 0, size: 0 }
    let plot = { x: 0, y: 0, size: 0 }
    let pill = { x: 0, y: 0, width: 0 }
    let bar = { x: 0, y: 0, width: 0 }
    let dot = 28
    let wake: [number, number, number, number][] = []
    const at = ([x, y]: Spot): Spot => [plot.x + x * plot.size, plot.y + (1.42 - y) * (plot.size / 1.6)]
    const handle = (p: number): Spot => {
      const u = spring(between(p, beats.plot, beats.bent))
      return [mix(0.74, 0.46, u), mix(0.72, 1.36, u)]
    }
    const curve = (p: number, u: number): Spot => {
      const [x, y] = handle(p)
      return [bezier(0, 0.22, x, 1, u), bezier(0, 0.02, y, 1, u)]
    }
    const pan = (p: number, width: number) =>
      width * (glide(between(p, beats.sent, beats.plot)) + glide(between(p, beats.thrown, beats.film)))
    const typed = (p: number) => Math.round(request.length * between(p, beats.type, beats.sent - 0.02))
    const pose = (p: number, width: number): [number, number, number, number] => {
      const count = typed(p)
      const line = Math.max(
        0,
        rows.findLastIndex((row) => count > row.from),
      )
      const row = rows[line]!
      const caret: Spot = [
        words.x + row.ends[Math.min(count - row.from, row.text.length)]!,
        words.y + words.size * (line - 0.34),
      ]
      const tall = words.size * 1.12
      if (p < beats.sent) return [...caret, 4, tall]
      if (p < beats.bent) {
        const u = glide(between(p, beats.sent, beats.plot))
        const [hx, hy] = at(handle(p))
        const shape = glide(between(p, beats.sent, beats.sent + 0.03))
        return [...lob(caret, [width + hx, hy], u, plot.size * 0.24), mix(4, dot, shape), mix(tall, dot, shape)]
      }
      const run = between(p, beats.bent + 0.015, beats.thrown)
      if (p < beats.thrown) {
        const [hx, hy] = at(handle(p))
        const [sx, sy] = at(curve(p, 0))
        const hop = settle(between(p, beats.bent, beats.bent + 0.015))
        const [cx, cy] = at(curve(p, run))
        return run > 0 ? [width + cx, cy, dot, dot] : [width + mix(hx, sx, hop), mix(hy, sy, hop), dot, dot]
      }
      const [ex, ey] = at([1, 1])
      const u = glide(between(p, beats.thrown, beats.film))
      const head: Spot = [2 * width + bar.x + bar.width * between(p, beats.film, beats.cut), bar.y]
      const [x, y] = lob([width + ex, ey], head, u, plot.size * 0.16)
      return [x, y, dot, dot]
    }
    const journey = joinJourney(view, { area: track, pinned: true })
    const scene = createScene(view, {
      track,
      near() {
        still.src = poster
        void still.decode().then(() => {
          if (!live || motion) return
          film.drawImage(still, 0, 0, 1600, 900)
          scene.wake()
        })
        void import("../../frames/kit/sculptures/wall-switch")
          .then(async ({ default: loaded }) => {
            await scrollRest(() => !live || progress > beats.bent)
            await Promise.all([loaded.prepare?.(), filmFonts("times")])
            if (!live) return
            motion = loaded
            scene.wake()
          })
          .catch(() => undefined)
      },
      resize({ width, height }) {
        pen = fitCanvas(canvas, width, height)
        color = tokens(view, ["--sd-fg", "--site-canvas", "--site-line", "--site-signal", "--site-well"])
        const wide = width > height
        const box = view.getBoundingClientRect()
        const heading = title.getBoundingClientRect()
        const left = title.offsetLeft
        const phone = width < 760 && !wide
        const chrome = Number.parseFloat(getComputedStyle(view).scrollMarginTop)
        const top = heading.bottom - box.top
        words = phone
          ? { x: left, y: 0, size: Math.min((width - 2 * left) * 0.235, height * 0.12) }
          : { x: left, y: top + Math.min(110, height * 0.12), size: clamp(width / 34, 22, 44) }
        if (phone) words.y = mix(top, height, 0.46) - words.size * 0.7
        const size = wide ? Math.min(width * 0.42, (height - chrome) * 0.94) : Math.min(width * 0.8, height * 0.5)
        plot = wide
          ? { x: width * 0.12, y: chrome + (height - chrome - size * 0.94) / 2, size }
          : { x: (width - size) / 2, y: chrome + (height - chrome - size * 1.62) * 0.46, size }
        pill = wide
          ? { x: width * 0.76, y: plot.y + size * 0.52, width: Math.min(width * 0.25, height * 0.5) }
          : { x: width / 2, y: plot.y + size * 1.42, width: size * 0.74 }
        bar = { x: left, y: height - Math.max(28, height * 0.06), width: width - 2 * left }
        dot = clamp(width / 48, 20, 32)
        wake = []
        pen.font = `500 ${words.size}px ${getComputedStyle(view).fontFamily}`
        pen.letterSpacing = "-0.03em"
        const parts = phone ? ["Make the ", "switch ", "spring."] : [request]
        rows = parts.map((text, i) => ({
          text,
          from: parts.slice(0, i).join("").length,
          ends: Array.from({ length: text.length + 1 }, (_, n) => pen.measureText(text.slice(0, n)).width + 3),
        }))
      },
      draw({ width, height, scroll, still: calm }, dt) {
        const target = calm ? 0.16 : scroll
        progress = dt ? follow(progress, target, dt, 12) : target
        const p = progress
        const camera = pan(p, width)
        pen.globalAlpha = 1
        pen.fillStyle = color["--site-canvas"]
        pen.fillRect(0, 0, width, height)
        title.style.transform = `translateX(${-camera}px)`
        if (camera < width) {
          pen.fillStyle = color["--sd-fg"]
          pen.font = `500 ${words.size}px ${getComputedStyle(view).fontFamily}`
          pen.letterSpacing = "-0.03em"
          rows.forEach((row, i) =>
            pen.fillText(
              row.text.slice(0, Math.max(0, typed(p) - row.from)),
              words.x - camera,
              words.y + i * words.size,
            ),
          )
        }
        const run = between(p, beats.bent + 0.015, beats.thrown)
        if (camera > 0 && camera < 2 * width) {
          pen.save()
          pen.translate(width - camera, 0)
          pen.lineWidth = 1
          pen.strokeStyle = color["--site-line"]
          pen.beginPath()
          for (let i = 0; i <= 8; i++) {
            const [x, top] = at([i / 8, 1.4])
            const [, bottom] = at([0, -0.08])
            pen.moveTo(x, top)
            pen.lineTo(x, bottom)
          }
          for (const y of [0, 0.25, 0.5, 0.75, 1, 1.25]) {
            pen.moveTo(...at([0, y]))
            pen.lineTo(...at([1, y]))
          }
          pen.stroke()
          const start = at([0, 0])
          const end = at([1, 1])
          const one = at([0.22, 0.02])
          const two = at(handle(p))
          pen.strokeStyle = pen.fillStyle = color["--sd-fg"]
          pen.lineWidth = 1.5
          pen.beginPath()
          pen.moveTo(...start)
          pen.lineTo(...one)
          pen.moveTo(...end)
          pen.lineTo(...two)
          pen.stroke()
          pen.lineWidth = 5
          pen.lineCap = "round"
          pen.beginPath()
          pen.moveTo(...start)
          pen.bezierCurveTo(...one, ...two, ...end)
          pen.stroke()
          for (const [x, y] of [start, end, one]) {
            pen.beginPath()
            pen.arc(x, y, 8, 0, 7)
            pen.fill()
          }
          if (run > 0) {
            pen.beginPath()
            pen.arc(two[0], two[1], 8, 0, 7)
            pen.fill()
          }
          const value = run > 0 ? curve(p, run)[1] : 0
          const high = pill.width * 0.54
          const inset = high * 0.08
          const knob = high - 2 * inset
          pen.fillStyle = color["--site-well"]
          pen.beginPath()
          pen.roundRect(pill.x - pill.width / 2, pill.y - high / 2, pill.width, high, high / 2)
          pen.fill()
          pen.globalAlpha = clamp(value)
          pen.fillStyle = color["--sd-fg"]
          pen.fill()
          pen.globalAlpha = 1
          pen.fillStyle = color["--site-canvas"]
          pen.beginPath()
          pen.arc(pill.x - pill.width / 2 + high / 2 + (pill.width - high) * value, pill.y, knob / 2, 0, 7)
          pen.fill()
          pen.restore()
        }
        const reel = calm ? 0.42 : mix(0.13, 0.93, between(p, beats.film, beats.cut))
        if (camera > width || calm) {
          if (motion && shown !== reel) {
            try {
              paint(film, motion, reel)
            } catch {
              film.drawImage(still, 0, 0, 1600, 900)
              motion = undefined
            }
            shown = reel
          }
          const wide = width > height
          if (calm && wide) coverInto(pen, screen, width * 0.58, 0, width * 0.42, height)
          else if (calm) coverInto(pen, screen, 0, height * 0.62, width, height * 0.38)
          else {
            const lift = clamp((width * 9) / 16 - height, 0, 48)
            coverInto(pen, screen, 2 * width - camera, -lift, width, height + lift)
            pen.fillStyle = "rgb(0 0 0 / 0.22)"
            pen.fillRect(2 * width - camera + bar.x, bar.y - 1.5, bar.width, 3)
          }
        }
        const [x, y, w, h] = pose(p, width)
        const now: [number, number, number, number] = [x - camera, y, w, h]
        journey.move({ x: now[0], y, width: w, height: h })
        const leap = wake[0] ? Math.hypot(wake[0][0] - now[0], wake[0][1] - now[1]) : 0
        wake = leap > width * 0.25 || (travelling() && journey.weight() < 1) ? [now] : [now, ...wake].slice(0, 14)
        pen.fillStyle = color["--site-signal"]
        pen.strokeStyle = color["--site-signal"]
        pen.lineCap = "butt"
        for (let i = wake.length - 1; i > 0; i--) {
          const from = wake[i]!
          const to = wake[i - 1]!
          const fade = 1 - i / wake.length
          pen.globalAlpha = 0.5 * fade
          pen.lineWidth = Math.min(from[2], from[3]) * fade
          pen.beginPath()
          pen.moveTo(from[0], from[1])
          pen.lineTo(to[0], to[1])
          pen.stroke()
        }
        if (!travelling()) {
          pen.globalAlpha = 1
          pen.beginPath()
          pen.roundRect(now[0] - w / 2, y - h / 2, w, h, Math.min(w, h) / 2)
          pen.fill()
        }
        pen.globalAlpha = 1
        view.style.setProperty("--credit", String(between(p, 0.9, 0.95)))
        setDone(p > 0.9)
        const tail = wake.at(-1)!
        return p !== target || Math.hypot(tail[0] - now[0], tail[1] - now[1]) > 0.5
      },
    })
    return () => {
      live = false
      journey.leave()
      scene.dispose()
    }
  })
  return (
    <section class="home-band home-request" ref={track} aria-labelledby="request-title" data-agent-hidden>
      <div class="request-view" ref={view}>
        <canvas ref={canvas} aria-hidden="true" />
        <h2 id="request-title" ref={title}>
          From request
          <br />
          to film
        </h2>
        <p class="sr-only">
          “{request}” The agent bends the easing curve, the switch overshoots and settles, and the same movement becomes
          the film Wall Switch.
        </p>
        <a class="film-credit" href="/frames/#/wall-switch" inert={!done()}>
          Wall Switch <ArrowRightIcon />
        </a>
      </div>
    </section>
  )
}
