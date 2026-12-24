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
  cruise,
  fitCanvas,
  follow,
  layer,
  mix,
  scrollScript,
  scrub,
  tokens,
} from "../lib/scene"
import "./home-request.css"

const opening = 0.13
type Spot = [x: number, y: number]
const request = "Make the switch spring."
const wide = scrollScript({
  open: 0.2,
  type: 0.8,
  send: 0.8,
  land: 0.2,
  bend: 0.35,
  drop: 0.5,
  run: 0.6,
  leave: 0.3,
  turn: 0.7,
  play: 1.2,
  hold: 0.25,
})
const slim = scrollScript({
  open: 0.2,
  type: 1.5,
  send: 0.4,
  land: 0.15,
  bend: 0.25,
  drop: 0.35,
  run: 0.45,
  leave: 0.2,
  turn: 0.4,
  play: 0.7,
  hold: 0.2,
})
const upright = matchMedia("(max-width: 759px) and (orientation: portrait)")
const bezier = (a: number, b: number, c: number, d: number, u: number) =>
  (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c + u ** 3 * d
const lob = (from: Spot, to: Spot, u: number, height: number): Spot => [
  mix(from[0], to[0], u),
  mix(from[1], to[1], u) - height * Math.sin(Math.PI * u),
]
const stem: Spot = [0.22, 0.02]
const arc = (x: number, y: number, u: number): Spot => [bezier(0, stem[0], x, 1, u), bezier(0, stem[1], y, 1, u)]
const eased = (x: number, y: number, time: number): Spot => {
  let low = 0
  let high = 1
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2
    if (arc(x, y, middle)[0] < time) low = middle
    else high = middle
  }
  return arc(x, y, high)
}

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
    let beats = wide.at
    let rows: { text: string; ends: number[]; typed: [number, number] }[] = []
    let words = { x: 0, y: 0, size: 0 }
    let plot = { x: 0, y: 0, size: 0 }
    let pill = { x: 0, y: 0, width: 0 }
    let bar = { x: 0, y: 0, width: 0 }
    let dot = 28
    let wake: [number, number, number, number][] = []
    const at = ([x, y]: Spot): Spot => [plot.x + x * plot.size, plot.y + (1.42 - y) * (plot.size / 1.6)]
    const handle = (p: number): Spot => {
      const u = cruise(between(p, beats.land[0], beats.bend[1]))
      return [mix(0.74, 0.46, u), mix(0.72, 1.36, u)]
    }
    const running = (p: number) => cruise(between(p, beats.run[0], beats.leave[1]))
    const pan = (p: number, width: number) =>
      width * (cruise(between(p, beats.send[0], beats.land[1])) + cruise(between(p, beats.leave[0], beats.turn[1])))
    const write = (p: number) => {
      const u = between(p, ...beats.type)
      const line = Math.max(
        0,
        rows.findLastIndex((row) => u >= row.typed[0]),
      )
      const row = rows[line]!
      const reach = mix(row.ends[0]!, row.ends.at(-1)!, between(u, ...row.typed))
      const next = rows[line + 1]
      return { line, reach, sweep: next ? between(u, row.typed[1], next.typed[0]) : 0 }
    }
    const caret = (p: number): [number, number, number, number] => {
      const { line, reach, sweep } = write(p)
      const across = cruise(between(sweep, 0.2, 0.8))
      const down = (cruise(between(sweep, 0, 0.35)) + cruise(between(sweep, 0.65, 1))) / 2
      const ball = cruise(between(sweep, 0, 0.2)) - cruise(between(sweep, 0.8, 1))
      const small = words.size * 0.18
      const tall = words.size * 1.12
      return [
        words.x + mix(reach, rows[line]!.ends[0]!, across),
        words.y + words.size * (line - 0.34 + down),
        mix(4, small, ball),
        mix(tall, small, ball),
      ]
    }
    const pose = (p: number, width: number): [number, number, number, number] => {
      if (p < beats.send[0]) return caret(p)
      const [hx, hy] = at(handle(p))
      if (p < beats.send[1]) {
        const [x, y, w, h] = caret(p)
        const shape = cruise(between(p, beats.send[0], mix(...beats.send, 0.2)))
        const flight = cruise(between(p, ...beats.send))
        return [...lob([x, y], [width + hx, hy], flight, plot.size * 0.24), mix(w, dot, shape), mix(h, dot, shape)]
      }
      if (p < beats.run[0]) {
        const [sx, sy] = at([0, 0])
        const u = cruise(between(p, ...beats.drop))
        return [width + mix(hx, sx, u), mix(hy, sy, u), dot, dot]
      }
      if (p < beats.turn[0]) {
        const [x, y] = at(eased(...handle(p), running(p)))
        return [width + x, y, dot, dot]
      }
      const [ex, ey] = at([1, 1])
      const head: Spot = [2 * width + bar.x + bar.width * cruise(between(p, ...beats.play)), bar.y]
      return [...lob([width + ex, ey], head, cruise(between(p, ...beats.turn)), plot.size * 0.16), dot, dot]
    }
    const show = (reel: number) => {
      if (!motion || shown === reel) return
      try {
        paint(film, motion, reel)
      } catch {
        film.drawImage(still, 0, 0, 1600, 900)
        motion = undefined
      }
      shown = reel
    }
    let asked = false
    const prepare = async () => {
      if (asked) return
      asked = true
      try {
        const [{ default: loaded }] = await Promise.all([
          import("../../frames/kit/sculptures/wall-switch"),
          filmFonts("times"),
        ])
        await loaded.prepare?.()
        if (!live) return
        motion = loaded
        if (progress < beats.leave[0]) show(opening)
        scene.wake()
      } catch {
        asked = false
      }
    }
    const events = new AbortController()
    const early = () => {
      if (typeof requestIdleCallback === "function") requestIdleCallback(() => live && void prepare())
    }
    if (document.readyState === "complete") early()
    else window.addEventListener("load", early, { once: true, signal: events.signal })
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
        void prepare()
      },
      resize({ width, height, still: calm }) {
        pen = fitCanvas(canvas, width, height)
        color = tokens(view, ["--sd-fg", "--site-canvas", "--site-line", "--site-signal", "--site-well"])
        const broad = width > height
        const box = view.getBoundingClientRect()
        const heading = title.getBoundingClientRect()
        const left = title.offsetLeft
        const phone = upright.matches
        beats = (phone ? slim : wide).at
        const chrome = Number.parseFloat(getComputedStyle(view).scrollMarginTop)
        const top = heading.bottom - box.top
        words = phone
          ? { x: left, y: 0, size: Math.min((width - 2 * left) * 0.235, height * 0.12) }
          : { x: left, y: top + Math.min(110, height * 0.12), size: clamp(width / 34, 22, 44) }
        if (phone) words.y = calm ? top + words.size * 0.95 : mix(top, height, 0.46) - words.size * 0.7
        const size = broad ? Math.min(width * 0.42, (height - chrome) * 0.94) : Math.min(width * 0.8, height * 0.5)
        plot = broad
          ? { x: width * 0.12, y: chrome + (height - chrome - size * 0.94) / 2, size }
          : { x: (width - size) / 2, y: chrome + (height - chrome - size * 1.62) * 0.46, size }
        pill = broad
          ? { x: width * 0.76, y: plot.y + size * 0.52, width: Math.min(width * 0.25, height * 0.5) }
          : { x: width / 2, y: plot.y + size * 1.42, width: size * 0.74 }
        bar = { x: left, y: height - Math.max(28, height * 0.06), width: width - 2 * left }
        dot = clamp(width / 48, 20, 32)
        wake = []
        pen.font = `500 ${words.size}px ${getComputedStyle(view).fontFamily}`
        pen.letterSpacing = "-0.03em"
        const parts = phone ? ["Make the ", "switch ", "spring."] : [request]
        const lengths = parts.map((text) => pen.measureText(text).width)
        const total = lengths.reduce((sum, length) => sum + length, 0) * 2 - lengths.at(-1)!
        let used = 0
        rows = parts.map((text, i) => {
          const from = used / total
          const to = (used + lengths[i]!) / total
          used += lengths[i]! * 2
          return {
            text,
            ends: Array.from({ length: text.length + 1 }, (_, n) => pen.measureText(text.slice(0, n)).width + 3),
            typed: [from, to],
          }
        })
      },
      draw({ width, height, scroll, still: calm }, dt) {
        const target = calm ? beats.send[0] : scroll
        progress = dt ? follow(progress, target, dt, scrub) : target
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
          const { line, reach } = write(p)
          rows.slice(0, line + 1).forEach(({ text }, i) => {
            const y = words.y + i * words.size
            pen.save()
            if (i === line && p < beats.type[1]) {
              pen.beginPath()
              pen.rect(0, y - words.size, words.x + reach, words.size * 1.5)
              pen.clip()
            }
            pen.fillText(text, words.x - camera, y)
            pen.restore()
          })
        }
        const run = running(p)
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
          const one = at(stem)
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
          if (p > beats.drop[0]) {
            pen.beginPath()
            pen.arc(two[0], two[1], 8, 0, 7)
            pen.fill()
          }
          const value = run > 0 ? eased(...handle(p), run)[1] : 0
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
        const reel = calm ? 0.42 : mix(opening, 0.93, cruise(between(p, ...beats.play)))
        if (camera > width || calm) {
          show(reel)
          const broad = width > height
          if (calm && broad) coverInto(pen, screen, width * 0.58, 0, width * 0.42, height)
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
        wake =
          p < beats.send[0] || leap > width * 0.25 || (travelling() && journey.weight() < 1)
            ? [now]
            : [now, ...wake].slice(0, 14)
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
        view.style.setProperty("--credit", String(between(p, mix(...beats.play, 0.75), mix(...beats.play, 0.95))))
        setDone(p > mix(...beats.play, 0.75))
        const tail = wake.at(-1)!
        return p !== target || Math.hypot(tail[0] - now[0], tail[1] - now[1]) > 0.5
      },
    })
    return () => {
      live = false
      events.abort()
      journey.leave()
      scene.dispose()
    }
  })
  return (
    <section
      class="home-band home-request"
      ref={track}
      style={{ "--screens": wide.screens, "--phone-screens": slim.screens }}
      aria-labelledby="request-title"
      data-agent-hidden
    >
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
        <a class="film-credit" href="/frames/wall-switch" inert={!done()}>
          Wall Switch <ArrowRightIcon />
        </a>
      </div>
    </section>
  )
}
