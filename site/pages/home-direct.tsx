import { createEffect, createSignal, For, onSettled, Show } from "solid-js"
import poster from "../../frames/kit/library/posters/verb-director.webp"
import type { Player } from "../../frames/kit/shared/playback"
import { paint, type Motion } from "../../frames/kit/shared/frame"
import type { Take } from "../lib/direct-take"
import { joinJourney, travelling } from "../lib/journey"
import { tintBar } from "../lib/page-tools"
import { mountTurn } from "../lib/mount-nearby"
import { ArrowIcon, PlayIcon } from "../lib/icons"
import { CopyButton } from "../lib/copy"
import { filmFonts } from "../lib/film-fonts"
import { prefersReducedMotion } from "../lib/motion"
import { clamp, createScene, fitCanvas, follow, layer, mix, tokens } from "../lib/scene"
import { usePreviewVisibility } from "./home-showcase"
import "./home-direct.css"

type Direction = Take & { request: string; note: string; preview: number }
const takes: Direction[] = [
  {
    request: "Start in the curve editor.",
    note: "Open with the spring from Curve Editor.",
    marks: {},
    input: "curve-editor",
    preview: 29,
  },
  {
    request: "Give the mesh more time.",
    note: "Let the wireframe turn for 37 frames.",
    marks: { revolve: "34f", roll: "63f", glaze: "71f" },
    preview: 55,
  },
  {
    request: "Get to the glaze sooner.",
    note: "Reveal the finished piece 18 frames earlier.",
    marks: { lead: "20f", revolve: "26f", roll: "35f", glaze: "42f" },
    preview: 64,
  },
]
const clips = ["Trace", "Revolve", "Glaze"]
const thumbs = 40
const palette = ["--sd-fg", "--sd-bg", "--sd-muted", "--site-signal-inv"] as const
function command(take: Direction) {
  const args = ["npx sodium-mcp frames backbone verb-director"]
  if (take.input) args.push("--fill Trace=" + take.input)
  for (const [key, value] of Object.entries(take.marks)) args.push("--mark " + key + "=" + value)
  return [...args, "--to ./wheel"].join(" ")
}

export function HomeDirect() {
  let root!: HTMLElement
  let canvas!: HTMLCanvasElement
  let edit!: HTMLDivElement
  let strip!: HTMLCanvasElement
  let scrub!: HTMLInputElement
  let timeline: ReturnType<typeof createScene>
  let film: Motion | undefined
  let cuts = [0, 0, 0, 0]
  let position = 0
  let strap = { left: 0, scale: 1 }
  let atlas: HTMLCanvasElement | undefined
  let sheet: CanvasRenderingContext2D | undefined
  let drawn = 0
  let director: typeof import("../lib/direct-take") | undefined
  let player: Player | undefined
  let pending = false,
    started = false,
    disposed = false,
    touched = false
  const [selected, setSelected] = createSignal(2)
  const [ready, setReady] = createSignal(false)
  const [playing, setPlaying] = createSignal(false)
  const [failed, setFailed] = createSignal(false)
  const { near, visible, autoplay } = usePreviewVisibility(() => root)
  const show = (index: number, play: boolean) => {
    if (!director) return
    const take = takes[index]!
    const directed = director.directTake(take)
    film = directed.film
    cuts = directed.cuts
    sheet = layer(160, 90).getContext("2d")!
    drawn = 0
    player?.dispose()
    player = director.playback(canvas, film, {
      progress: play ? 0 : take.preview / 80,
      loop: false,
      onFrame: (state) => {
        position = state.progress
        scrub.value = String(Math.round(position * 1000))
        timeline.wake()
        setPlaying(state.playing)
      },
    })
    setReady(true)
    if (play) {
      started = true
      player.play()
    }
  }
  const seek = (to: number) => {
    touched = true
    player?.pause()
    player?.seek(to)
  }
  createEffect(near, (approaching) => {
    if (!approaching || pending || director) return
    pending = true
    void Promise.all([import("../lib/direct-take"), filmFonts("book", "mono")])
      .then(async ([module]) => {
        await mountTurn(() => disposed)
        if (disposed) return
        const last = takes.at(-1)!
        paint(layer(160, 90).getContext("2d")!, module.directTake(last).film, last.preview / 80)
        await mountTurn(() => disposed)
        if (disposed) return
        director = module
        show(selected(), autoplay() && !touched)
      })
      .catch(() => {
        if (!disposed) setFailed(true)
      })
  })
  createEffect(visible, (active) => {
    if (!active) player?.pause()
  })
  createEffect(autoplay, (run) => {
    if (!run) player?.pause()
    else if (!touched && player && player.state.progress < 1) {
      if (!started) player.seek(0)
      started = true
      player.play()
    }
  })
  onSettled(() => tintBar(root))
  onSettled(() => {
    let pen: CanvasRenderingContext2D
    let color = tokens(edit, palette)
    let face = ""
    let edges: number[] = []
    let head = 0
    const journey = joinJourney(edit, { area: root, plumb: "out" })
    timeline = createScene(edit, {
      resize({ width, height }) {
        pen = fitCanvas(strip, width, height)
        color = tokens(edit, palette)
        face = getComputedStyle(edit).getPropertyValue("--site-font-display")
      },
      draw({ width, height, still }, dt) {
        pen.clearRect(0, 0, width, height)
        const pad = Math.min(24, width * 0.05)
        const needle = mix(pad, width - pad, position)
        journey.move({ x: needle, y: 10, width: 18 })
        if (!film || !sheet) return false
        atlas ??= layer(160 * thumbs, 90)
        const tray = atlas.getContext("2d")!
        for (let n = 0; n < 2 && drawn < thumbs; n++, drawn++) {
          paint(sheet, film, (drawn + 0.5) / thumbs)
          tray.drawImage(sheet.canvas, drawn * 160, 0)
        }
        if (still && drawn < thumbs) requestAnimationFrame(timeline.wake)
        if (!edges.length || !dt) edges = [...cuts]
        edges = edges.map((edge, i) => follow(edge, cuts[i]!, dt, 11))
        head = position * film.duration
        const scale = Math.max(260, (width - 2 * pad) / edges.at(-1)!)
        const left = needle - head * scale
        strap = { left, scale }
        const row = Math.min(44, height * 0.32)
        const top = 12
        const deep = height - row - top - 16
        const box = (from: number, to: number, y: number, h: number) => {
          pen.beginPath()
          pen.roundRect(left + from * scale + 2, y, Math.max(0, (to - from) * scale - 4), h, 10)
        }
        for (const [i, name] of clips.entries()) {
          const from = edges[i]!
          const to = edges[i + 1]!
          const active = head >= from && (head < to || i === clips.length - 1)
          pen.fillStyle = active ? color["--sd-fg"] : color["--sd-muted"]
          box(from, to, top, row)
          pen.fill()
          pen.save()
          pen.clip()
          pen.fillStyle = active ? color["--sd-bg"] : color["--sd-fg"]
          pen.font = `640 ${row * 0.46}px ${face}`
          pen.letterSpacing = "-0.03em"
          pen.fillText(name, Math.max(left + from * scale, 0) + 16, top + row * 0.66)
          pen.restore()
          pen.save()
          box(from, to, top + row + 6, deep)
          pen.clip()
          const cell = (deep * 16) / 9
          for (let x = left + from * scale; x < left + to * scale; x += cell) {
            if (x > width || x + cell < 0) continue
            const time = clamp((x + cell / 2 - left) / scale / film.duration)
            const frame = Math.min(drawn - 1, Math.floor(time * thumbs))
            pen.drawImage(atlas, frame * 160, 0, 160, 90, x, top + row + 6, cell, deep)
          }
          pen.restore()
        }
        pen.fillStyle = color["--site-signal-inv"]
        pen.fillRect(needle - 1.5, 0, 3, height)
        if (!travelling()) {
          pen.beginPath()
          pen.arc(needle, 10, 9, 0, 7)
          pen.fill()
        }
        return drawn < thumbs || edges.some((edge, i) => edge !== cuts[i])
      },
    })
    return () => {
      disposed = true
      journey.leave()
      player?.dispose()
      timeline.dispose()
    }
  })
  return (
    <section ref={root} aria-labelledby="direct-title" class="home-direct home-band" data-agent-hidden>
      <div class="home-heading home-band-inner">
        <h2 id="direct-title">Direct a film</h2>
        <a class="home-link" href="/frames/">
          Browse Frames <ArrowIcon />
        </a>
      </div>
      <div class="direction-stage home-band-inner">
        <div class="direction-demo">
          <div class="direction-film">
            <Show when={!ready()}>
              <img loading="lazy" src={poster} alt="A fluted ceramic vase with a green glaze" />
            </Show>
            <canvas
              ref={canvas}
              width="1280"
              height="720"
              hidden={!ready()}
              role="img"
              aria-label="A drawn profile turns into a wireframe and then a glazed vessel."
            />
          </div>
        </div>
        <div class="direction-script">
          <div class="direction-choices" role="group" aria-label="Choose a direction">
            <For each={takes}>
              {(take, i) => (
                <button
                  type="button"
                  disabled={!ready()}
                  aria-pressed={selected() === i() ? "true" : "false"}
                  onClick={() => {
                    touched = true
                    setSelected(i())
                    show(i(), !prefersReducedMotion())
                  }}
                >
                  {take.request}
                  <small>{take.note}</small>
                </button>
              )}
            </For>
          </div>
          <div class="direction-cli">
            <code>
              <For each={command(takes[selected()]!).split(" ")}>
                {(arg, i) => (
                  <>
                    {i() > 0 ? " " : ""}
                    <span>{arg}</span>
                  </>
                )}
              </For>
            </code>
            <CopyButton text={() => command(takes[selected()]!)} ariaLabel="Copy this Frames command" />
          </div>
          <Show when={failed()}>
            <p>
              Couldn’t load the film. <a href="/frames/verb-director">Open in Frames</a>
            </p>
          </Show>
        </div>
      </div>
      <div class="direction-edit" ref={edit}>
        <canvas ref={strip} aria-hidden="true" />
        <input
          ref={scrub}
          type="range"
          min="0"
          max="1000"
          step="1"
          value="0"
          disabled={!ready()}
          aria-label="Film position"
          onInput={(event) => seek(Number(event.currentTarget.value) / 1000)}
          onPointerDown={(event) => {
            event.preventDefault()
            event.currentTarget.focus()
            if (!film) return
            const at = event.clientX - edit.getBoundingClientRect().left - strap.left
            seek(clamp(at / strap.scale / film.duration))
          }}
        />
        <button
          type="button"
          class="direction-play"
          disabled={!ready()}
          aria-label={playing() ? "Pause take" : "Play take"}
          onClick={() => {
            touched = true
            if (player?.state.playing) player.pause()
            else player?.play()
          }}
        >
          <Show when={playing()} fallback={<PlayIcon />}>
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z" />
            </svg>
          </Show>
        </button>
      </div>
    </section>
  )
}
