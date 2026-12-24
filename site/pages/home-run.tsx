import { createSignal, For, onSettled, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { AnimatedNumber } from "@/components/ui/animated-number"
import { DotMatrix } from "@/components/ui/dot-matrix"
import { ProgressRing } from "@/components/ui/progress-ring"
import { RotationDial } from "@/components/ui/rotation-dial"
import { SplitFlap } from "@/components/ui/split-flap"
import { Switch } from "@/components/ui/switch"
import { VoiceVisualizer } from "@/components/ui/voice-visualizer"
import cutPaper from "../../frames/kit/library/posters/cut-paper.webp"
import letterOverlap from "../../frames/kit/library/posters/letter-overlap.webp"
import loudhailer from "../../frames/kit/library/posters/loudhailer.webp"
import numeral from "../../frames/kit/library/posters/swiss-numeral.webp"
import totem from "../../frames/kit/library/posters/totem.webp"
import type { Font } from "../../frames/kit/shared/fonts"
import type { Player } from "../../frames/kit/shared/playback"
import type { Motion } from "../../frames/kit/shared/frame"
import { CATALOG_COMPONENTS, MOTIONS, orderedBlocks, PRIMITIVES, TEMPLATES } from "../lib/discovery"
import { filmFonts } from "../lib/film-fonts"
import { framePages } from "../lib/frame-data"
import { joinJourney } from "../lib/journey"
import { prefersReducedMotion } from "../lib/motion"
import { between, createScene, follow, mix } from "../lib/scene"
import "./home-run.css"

type Film = { id: string; name: string; poster: string; type: Font[]; load: () => Promise<{ default: Motion }> }
const films: Film[] = [
  {
    id: "swiss-numeral",
    name: "Swiss Numeral",
    poster: numeral,
    type: ["swiss"],
    load: () => import("../../frames/kit/motions/swiss-numeral"),
  },
  {
    id: "cut-paper",
    name: "Cut Paper",
    poster: cutPaper,
    type: ["condensed", "geometric"],
    load: () => import("../../frames/kit/sequences/cut-paper"),
  },
  {
    id: "totem",
    name: "Totem",
    poster: totem,
    type: ["display"],
    load: () => import("../../frames/kit/motions/totem"),
  },
  {
    id: "loudhailer",
    name: "Loudhailer",
    poster: loudhailer,
    type: ["condensed"],
    load: () => import("../../frames/kit/motions/loudhailer"),
  },
  {
    id: "letter-overlap",
    name: "Letter Overlap",
    poster: letterOverlap,
    type: ["swiss"],
    load: () => import("../../frames/kit/motions/letter-overlap"),
  },
]
const lead = 110
const waves = [0.3, 0.62, 0.44, 0.9, 0.7]
const pieces = [MOTIONS, PRIMITIVES, CATALOG_COMPONENTS, orderedBlocks, TEMPLATES, framePages].flat().length
const words = ["", CATALOG_COMPONENTS.length + " COMPONENTS"]

type Layout = {
  tall: boolean
  deep: boolean
  width: number
  height: number
  left: number
  right: number
  bend: number
  rows: [number, number, number]
  films: number
  columns: number
  cell: number
  flap?: [number, number]
}
const wide = (view: number, room: number): Layout => {
  const short = room < 320
  const height = short ? 520 : 640
  const width = Math.round(Math.max(1440, (view * height) / Math.max(1, room)) / 8) * 8
  const top = height - 488
  return {
    tall: false,
    deep: false,
    width,
    height,
    left: 168,
    right: width - 168,
    bend: 116,
    rows: [top, top + 232, top + 464],
    films: 5,
    columns: 5,
    cell: 228,
    flap: short ? undefined : [156, 1120],
  }
}
const phone = matchMedia("(max-width: 760px)")
const tall = (height: number): Layout => {
  const top = 136
  const step = (height - 48 - top) / 2
  const deep = step > 460
  return {
    tall: true,
    deep,
    width: 720,
    height,
    left: 192,
    right: 528,
    bend: 150,
    rows: [top, top + step, top + step * 2],
    films: deep ? 4 : 2,
    columns: 2,
    cell: 248,
    flap: [36, 648],
  }
}
const fitting = (width: number, height: number) =>
  phone.matches ? tall(Math.round(Math.max(880, (720 * height) / Math.max(1, width)) / 8) * 8) : wide(width, height)
const route = ({ width, left, right, rows, bend }: Layout) => {
  const [a, b, c] = rows
  return `M${width + 60} ${a}H${left}A${bend} ${(b - a) / 2} 0 0 0 ${left} ${b}H${right}A${bend} ${(c - b) / 2} 0 0 1 ${right} ${c}H-60`
}
const half = (a: number, b: number) => {
  const h = ((a - b) / (a + b)) ** 2
  return (Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)))) / 2
}

function FilmCell(props: { film: Film; lit: boolean; bind: (play: () => void) => void }) {
  let canvas!: HTMLCanvasElement
  onSettled(() => {
    let live = true
    let player: Player | undefined
    let opening: Promise<void> | undefined
    const open = async () => {
      const [{ default: motion }, { playback }] = await Promise.all([
        props.film.load(),
        import("../../frames/kit/shared/playback"),
        filmFonts(...props.film.type),
      ])
      await motion.prepare?.()
      if (!live) return
      player = playback(canvas, motion, { progress: 0, loop: false })
      canvas.hidden = false
    }
    props.bind(() => {
      if (prefersReducedMotion()) return
      opening ??= open()
      void opening.then(
        () => {
          player?.seek(0)
          player?.play()
        },
        () => {
          opening = undefined
        },
      )
    })
    return () => {
      live = false
      player?.dispose()
    }
  })
  return (
    <a class="run-film" data-lit={props.lit ? "" : undefined} href={"/frames/" + props.film.id}>
      <img src={props.film.poster} alt="" loading="lazy" />
      <canvas ref={canvas} width="560" height="315" hidden />
      <span class="sr-only">{props.film.name}</span>
    </a>
  )
}

export function HomeRun() {
  let section!: HTMLElement
  let view!: HTMLDivElement
  let stage!: HTMLDivElement
  let track!: SVGPathElement
  let trail!: SVGPathElement
  let ball!: HTMLSpanElement
  let scene: ReturnType<typeof createScene>
  let progress = 0
  let world = { scale: 1, x: 0, y: 0 }
  let length = 0
  let next = 0
  let marks: { at: number; run: () => void; undo: () => void }[] = []
  const plays: (() => void)[] = []
  const [layout, setLayout] = createSignal<Layout>(fitting(innerWidth, innerHeight - 160))
  const [flap, setFlap] = createSignal(0)
  const [on, setOn] = createSignal(false)
  const [angle, setAngle] = createSignal(0)
  const [levels, setLevels] = createSignal<number[]>([0, 0, 0, 0, 0])
  const [count, setCount] = createSignal(0)
  const [ring, setRing] = createSignal(0)
  const [matrix, setMatrix] = createSignal(false)
  const [lit, setLit] = createSignal(0)
  const parts: {
    name: string
    wide: number
    tall?: number
    upper?: boolean
    hit: () => void
    undo: () => void
    view: () => JSX.Element
  }[] = [
    {
      name: "switch",
      wide: 236,
      tall: 176,
      hit: () => setOn(true),
      undo: () => setOn(false),
      view: () => <Switch aria-label="Track power" checked={on()} onCheckedChange={setOn} />,
    },
    {
      name: "dial",
      wide: 436,
      tall: 368,
      hit: () => setAngle(270),
      undo: () => setAngle(0),
      view: () => <RotationDial label="Turn" value={angle()} onValueChange={setAngle} />,
    },
    {
      name: "voice",
      wide: 646,
      tall: 548,
      upper: true,
      hit: () => setLevels(waves),
      undo: () => setLevels([0, 0, 0, 0, 0]),
      view: () => <VoiceVisualizer state="speaking" size="lg" label="Sound level" levels={levels()} />,
    },
    {
      name: "number",
      wide: 866,
      tall: 268,
      upper: true,
      hit: () => setCount(pieces),
      undo: () => setCount(0),
      view: () => <AnimatedNumber value={count()} label="Pieces in the library" />,
    },
    {
      name: "ring",
      wide: 1050,
      tall: 560,
      hit: () => setRing(100),
      undo: () => setRing(0),
      view: () => <ProgressRing size="lg" value={ring()} label="Track progress" />,
    },
    {
      name: "matrix",
      wide: 1212,
      hit: () => setMatrix(true),
      undo: () => setMatrix(false),
      view: () => <DotMatrix size="lg" pattern="spiral" status={matrix() ? "success" : "loading"} label="Rolling" />,
    },
  ]
  const shownParts = () =>
    layout().tall
      ? parts.filter((part) => part.tall && (layout().deep || !part.upper)).sort((a, b) => a.tall! - b.tall!)
      : parts
  const place = (part: (typeof parts)[number]) => {
    const { tall, left, right } = layout()
    return tall ? part.tall! : left + ((part.wide - 168) * (right - left)) / 1104
  }
  const shownFilms = () => films.slice(0, layout().films)
  const stack = () => layout().films / layout().columns
  const spot = (i: number) => {
    const { right, columns, tall } = layout()
    const end = right + (tall ? 28 : 8)
    return end - ((Math.floor(i / stack()) + 0.5) * (end - 24)) / columns
  }
  const plan = () => {
    const shape = layout()
    const [a, b, c] = shape.rows
    const first = shape.width + 60 - shape.left
    const second = first + half(shape.bend, (b - a) / 2)
    const third = second + shape.right - shape.left + half(shape.bend, (c - b) / 2)
    const fresh = [
      ...(shape.flap
        ? [{ at: shape.width + 60 - shape.flap[0] - shape.flap[1], run: () => setFlap(1), undo: () => setFlap(0) }]
        : []),
      ...shownParts().map((part) => ({
        at: second + place(part) - shape.left,
        run: part.hit,
        undo: part.undo,
      })),
      ...shownFilms().map((_, i) => ({
        at: third + shape.right - spot(i),
        run: () => {
          setLit(i + 1)
          plays[i]?.()
        },
        undo: () => setLit(i),
      })),
    ]
    if (fresh.length !== marks.length) while (next > 0) marks[--next]!.undo()
    marks = fresh
    length = track.getTotalLength()
  }
  onSettled(() => {
    const journey = joinJourney(view, { area: section, pinned: true })
    scene = createScene(view, {
      track: section,
      resize({ width, height }) {
        const shape = fitting(width, height)
        if (shape.height !== layout().height || shape.width !== layout().width || shape.tall !== layout().tall) {
          setLayout(shape)
          requestAnimationFrame(() => {
            if (view.isConnected) scene.refit()
          })
        }
        const scale = Math.min(width / shape.width, height / shape.height)
        world = { scale, x: (width - shape.width * scale) / 2, y: (height - shape.height * scale) / 2 }
        stage.style.transform = `translate(${world.x}px, ${world.y}px) scale(${scale})`
        plan()
      },
      draw({ scroll, still }, dt) {
        const target = still ? 1 : between(scroll, 0.04, 0.94)
        progress = dt ? follow(progress, target, dt, 12) : target
        const gone = mix(lead, length - lead, progress)
        const at = track.getPointAtLength(gone)
        ball.style.transform = `translate(${at.x}px, ${at.y}px)`
        journey.move({ x: world.x + at.x * world.scale, y: world.y + at.y * world.scale, width: 32 * world.scale })
        trail.style.strokeDasharray = `${gone} ${length}`
        while (next < marks.length && marks[next]!.at <= gone) marks[next++]!.run()
        while (next > 0 && marks[next - 1]!.at > gone) marks[--next]!.undo()
        return progress !== target
      },
    })
    return () => {
      journey.leave()
      scene.dispose()
    }
  })
  return (
    <section class="home-band home-run" ref={section} aria-labelledby="run-title">
      <div class="run-pin">
        <div class="home-heading home-band-inner" data-agent-hidden>
          <h2 id="run-title">Set it rolling</h2>
        </div>
        <div class="run-view" ref={view}>
          <div
            class="run-world"
            ref={stage}
            data-agent-hidden
            style={{ width: `${layout().width}px`, height: `${layout().height}px` }}
          >
            <svg width={layout().width} height={layout().height} fill="none" stroke-linecap="round" aria-hidden="true">
              <path class="run-bed" ref={track} d={route(layout())} />
              <path class="run-trail" ref={trail} d={route(layout())} />
            </svg>
            <Show when={layout().flap}>
              {(box) => (
                <div
                  class="run-flap"
                  style={{
                    left: `${box()[0]}px`,
                    width: `${box()[1]}px`,
                    bottom: `${layout().height - layout().rows[0] + 36}px`,
                  }}
                >
                  <SplitFlap
                    messages={words}
                    columns={words[1]!.length}
                    rows={1}
                    value={flap()}
                    showControls={false}
                    label="Number of components"
                  />
                </div>
              )}
            </Show>
            <For each={shownParts()}>
              {(part) => (
                <div
                  class="run-part"
                  data-part={part.name}
                  style={{
                    left: `${place(part)}px`,
                    bottom: `${layout().height - layout().rows[1] + (layout().deep ? (part.upper ? 296 : 72) : 36)}px`,
                  }}
                >
                  <div>{part.view()}</div>
                </div>
              )}
            </For>
            <For each={shownFilms()}>
              {(film, i) => (
                <div
                  class="run-cell"
                  style={{
                    left: `${spot(i())}px`,
                    width: `${layout().cell}px`,
                    bottom: `${layout().height - layout().rows[2] + (layout().deep ? 48 : 32) + (i() % stack()) * (layout().cell * 0.5625 + 20)}px`,
                  }}
                >
                  <FilmCell film={film} lit={lit() > i()} bind={(play) => (plays[i()] = play)} />
                </div>
              )}
            </For>
            <span class="run-ball" ref={ball} aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  )
}
