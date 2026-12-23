import { createSignal, For, onSettled } from "solid-js"
import { paint, type Motion } from "../../frames/kit/shared/frame"
import { getItem, itemHref } from "../lib/catalog"
import { filmFonts } from "../lib/film-fonts"
import { joinJourney, travelling } from "../lib/journey"
import { ArrowIcon } from "../lib/icons"
import { between, clamp, coverInto, createScene, fitCanvas, follow, glide, layer, mix, tokens } from "../lib/scene"
import "./home-seam.css"

type Pen = CanvasRenderingContext2D
const pairs = [
  { label: "Tide", ui: "line-chart", film: { id: "waterline", name: "Waterline" } },
  { label: "Map", ui: "place-explorer", film: { id: "sea-chart", name: "Sea Chart" } },
]
const night = { paper: "#e9e4f7", ink: "#2b22a8", sun: "#ff6a4d", type: "#f4f1ff" }
const places = [
  ["Saltby", 336, 184],
  ["Morrow", 280, 380],
  ["Ketch Haven", 282, 603],
  ["Aldmouth", 1440, 290],
  ["Fen Staith", 1416, 552],
] as const
const names = ["--sd-fg", "--site-canvas", "--site-panel", "--site-line", "--site-signal", "--sd-muted-fg"] as const

export function HomeSeam() {
  let view!: HTMLDivElement
  let canvas!: HTMLCanvasElement
  let slider!: HTMLInputElement
  let scene: ReturnType<typeof createScene>
  let keyed: number | undefined
  const [pair, setPair] = createSignal(0)
  const chosen = () => pairs[pair()]!
  let which = 0
  onSettled(() => {
    const screen = layer(1600, 900)
    const map = screen.getContext("2d")!
    let pen: Pen
    let color = tokens(view, names)
    let chart: Motion | undefined
    let seam = -1
    let shown = 0
    let turn = 1
    let live = true
    const wave = (x: number, t: number, width: number, height: number) =>
      height * 0.47 -
      height * 0.15 * Math.sin((x / width) * 6.6 - 1.25 + t * 0.34) -
      height * 0.025 * Math.sin((x / width) * 13.2 + t * 0.25)
    const line = (t: number, width: number, height: number) => {
      pen.beginPath()
      for (let x = 0; x <= width + 8; x += 8) pen.lineTo(x, wave(x, t, width, height))
    }
    const half = (from: number, to: number, height: number, draw: () => void) => {
      pen.save()
      pen.beginPath()
      pen.rect(from, 0, to - from, height)
      pen.clip()
      draw()
      pen.restore()
    }
    const water = (t: number, width: number, height: number) => {
      const body = getComputedStyle(view).fontFamily
      const face = getComputedStyle(view).getPropertyValue("--site-font-display")
      const floor = height * 0.82
      half(0, seam, height, () => {
        pen.fillStyle = color["--site-panel"]
        pen.fillRect(0, 0, width, height)
        pen.strokeStyle = color["--site-line"]
        pen.lineWidth = 1
        pen.beginPath()
        for (let i = 0; i <= 5; i++) {
          const y = Math.round(mix(height * 0.18, floor, i / 5)) + 0.5
          pen.moveTo(0, y)
          pen.lineTo(width, y)
        }
        pen.stroke()
        pen.fillStyle = color["--sd-muted-fg"]
        pen.font = `500 14px ${body}`
        pen.textAlign = "center"
        const step = width < 700 ? 6 : 2
        for (let hour = step; hour < 24; hour += step)
          pen.fillText(String(hour).padStart(2, "0"), (hour / 24) * width, floor + 28)
        line(t, width, height)
        pen.lineWidth = 4
        pen.strokeStyle = color["--sd-fg"]
        pen.stroke()
        pen.lineTo(width + 8, floor)
        pen.lineTo(0, floor)
        pen.globalAlpha = 0.06
        pen.fillStyle = color["--sd-fg"]
        pen.fill()
      })
      half(seam, width, height, () => {
        pen.fillStyle = night.paper
        pen.fillRect(0, 0, width, height)
        pen.fillStyle = night.sun
        pen.beginPath()
        pen.arc(width * 0.86, height * (0.2 + 0.03 * Math.sin(t * 0.3)), Math.min(width, height) * 0.13, 0, 7)
        pen.fill()
        line(t, width, height)
        pen.lineTo(width + 8, height)
        pen.lineTo(0, height)
        pen.fillStyle = night.ink
        pen.fill()
        pen.strokeStyle = night.paper
        pen.globalAlpha = 0.16
        pen.lineWidth = 2
        for (let i = 1; i < 8; i++) {
          pen.beginPath()
          for (let x = 0; x <= width + 12; x += 12)
            pen.lineTo(x, mix(wave(x, t - i * 0.4, width, height), height, i / 8.6))
          pen.stroke()
        }
      })
      const y = wave(seam, t, width, height)
      const size = clamp(width / 28, 26, 52)
      const level = (1.2 + ((floor - y) / floor) * 6.4).toFixed(1) + " m"
      let top = y
      for (let x = seam - size * 4; x <= seam + size * 4; x += 12) top = Math.min(top, wave(x, t, width, height))
      pen.font = `640 ${size}px ${face}`
      pen.letterSpacing = "-0.04em"
      pen.textAlign = "right"
      pen.fillStyle = color["--sd-fg"]
      pen.globalAlpha = between(seam, size * 2.6, size * 3.4)
      pen.fillText(level, seam - size * 0.7, top - size * 0.6)
      pen.textAlign = "left"
      pen.fillStyle = night.ink
      pen.globalAlpha = between(width - seam, size * 2.6, size * 3.4)
      pen.fillText(level, seam + size * 0.7, top - size * 0.6)
      pen.globalAlpha = 1
      pen.letterSpacing = "0px"
      return y
    }
    const place = (t: number, width: number, height: number) => {
      if (chart) paint(map, chart, ((t * 0.7 + 3) % chart.duration) / chart.duration)
      pen.fillStyle = "#ece4d2"
      pen.fillRect(0, 0, width, height)
      if (chart) coverInto(pen, screen, 0, 0, width, height)
      const scale = Math.max(width / 1600, height / 900)
      half(0, seam, height, () => {
        pen.globalCompositeOperation = "saturation"
        pen.fillStyle = "#777"
        pen.fillRect(0, 0, width, height)
        pen.globalCompositeOperation = "source-over"
        pen.globalAlpha = 0.46
        pen.fillStyle = color["--site-panel"]
        pen.fillRect(0, 0, width, height)
        pen.globalAlpha = 1
        pen.font = `600 16px ${getComputedStyle(view).fontFamily}`
        pen.textAlign = "center"
        for (const [name, px, py] of places) {
          const x = (width - 1600 * scale) / 2 + px * scale
          const y = (height - 900 * scale) / 2 + py * scale
          const near = seam - x < 140
          const wide = Math.max(pen.measureText(name).width + 32, 146 * scale)
          pen.fillStyle = near ? color["--sd-fg"] : color["--site-panel"]
          pen.beginPath()
          pen.roundRect(x - wide / 2, y - 20, wide, 40, 20)
          pen.fill()
          pen.fillStyle = near ? color["--site-canvas"] : color["--sd-fg"]
          pen.fillText(name, x, y + 6)
        }
      })
      return height * 0.5
    }
    const journey = joinJourney(view)
    scene = createScene(view, {
      near() {
        void Promise.all([import("../../frames/kit/motions/sea-chart"), filmFonts("fell")]).then(
          ([{ default: motion }]) => {
            if (!live) return
            chart = motion
            scene.wake()
          },
        )
      },
      resize({ width, height }) {
        pen = fitCanvas(canvas, width, height, 1.5)
        color = tokens(view, names)
        seam = Math.min(seam < 0 ? width / 2 : seam, width)
      },
      draw({ width, height, time, x, over, still }, dt) {
        const sweep = 0.5 + 0.32 * Math.sin(between(time, 0.4, 5.4) * Math.PI * 2) * (1 - 0.3 * between(time, 3, 5.4))
        const target = width * (over ? x / width : (keyed ?? (still ? 0.5 : sweep)))
        if (over) keyed = undefined
        seam = dt ? follow(seam, target, dt, 9) : target
        slider.value = String(Math.round((seam / width) * 100))
        if (shown !== which) turn = dt ? Math.max(0, turn - dt / 0.18) : 0
        else turn = dt ? Math.min(1, turn + dt / 0.28) : 1
        if (turn === 0) shown = which
        if (still) turn = 1
        const y = shown ? place(time, width, height) : water(time, width, height)
        if (turn < 1) {
          pen.globalAlpha = 1 - glide(turn)
          pen.fillStyle = color["--site-canvas"]
          pen.fillRect(0, 0, width, height)
          pen.globalAlpha = 1
        }
        pen.fillStyle = color["--site-signal"]
        pen.fillRect(seam - 1.5, 0, 3, height)
        const radius = clamp(width / 90, 12, 16)
        journey.move({ x: seam, y, width: radius * 2 })
        if (travelling()) return
        pen.beginPath()
        pen.arc(seam, y, radius, 0, 7)
        pen.fill()
      },
    })
    return () => {
      live = false
      journey.leave()
      scene.dispose()
    }
  })
  return (
    <section class="home-band home-seam" aria-labelledby="seam-title" data-agent-hidden>
      <div class="home-heading home-band-inner">
        <h2 id="seam-title">One move, two pictures</h2>
        <div class="seam-pairs" role="group" aria-label="Choose a pair">
          <For each={pairs}>
            {(item, i) => (
              <button
                type="button"
                aria-pressed={pair() === i() ? "true" : "false"}
                onClick={() => {
                  which = i()
                  setPair(which)
                  scene.wake()
                }}
              >
                {item.label}
              </button>
            )}
          </For>
        </div>
      </div>
      <div class="seam-view" ref={view}>
        <canvas ref={canvas} aria-hidden="true" />
        <input
          ref={slider}
          type="range"
          min="0"
          max="100"
          value="50"
          aria-label={"Split between " + getItem(chosen().ui)!.title + " and " + chosen().film.name}
          onInput={(event) => {
            keyed = Number(event.currentTarget.value) / 100
            scene.wake()
          }}
        />
        <a class="film-credit" href={itemHref(getItem(chosen().ui)!)}>
          {getItem(chosen().ui)!.title} <ArrowIcon />
        </a>
        <a class="film-credit" href={"/frames/#/" + chosen().film.id}>
          {chosen().film.name} <ArrowIcon />
        </a>
      </div>
    </section>
  )
}
