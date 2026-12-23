import { createEffect, createSignal, onSettled, Show } from "solid-js"
import { loadFonts } from "../../frames/kit/shared/fonts"
import type { Motion } from "../../frames/kit/shared/frame"
import { playback, type Player } from "../../frames/kit/shared/playback"
import { useSegmentedIndicator } from "../lib/motion"
import { filmStill } from "../lib/stills"
import "./film-seam.css"

const films = import.meta.glob<Motion>(
  "../../frames/kit/motions/{curve-editor,verb-director,tide-curve,before-after,question-field,terminal-build,button-to-player,split-flap,receipt,sea-chart}.ts",
  { import: "default" },
)

function Reel(props: { film: string; open: boolean }) {
  let canvas!: HTMLCanvasElement
  let player: Player | undefined
  let still = false
  let seen = true
  let open = true
  const [ready, setReady] = createSignal(false)
  const [paper, setPaper] = createSignal("transparent")
  const roll = () => {
    if (!player) return
    if (open && seen && !still && !document.hidden) player.play()
    else player.pause()
  }
  onSettled(() => {
    const events = new AbortController()
    const { signal } = events
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    still = motion.matches
    const view = new IntersectionObserver((entries) => {
      seen = entries.at(-1)!.isIntersecting
      roll()
    })
    view.observe(canvas)
    document.addEventListener("visibilitychange", roll, { signal })
    motion.addEventListener(
      "change",
      () => {
        still = motion.matches
        roll()
      },
      { signal },
    )
    const load = async () => {
      const film = await films[`../../frames/kit/motions/${props.film}.ts`]!()
      await Promise.all([film.prepare?.(), loadFonts()])
      if (signal.aborted) return
      player = playback(canvas, film, { progress: still ? film.poster : 0 })
      setPaper(film.defaults.paper)
      setReady(true)
      roll()
    }
    void load().catch((error: unknown) => {
      if (!signal.aborted) console.error(error)
    })
    return () => {
      events.abort()
      view.disconnect()
      player?.dispose()
    }
  })
  createEffect(
    () => props.open,
    (next) => {
      if (next && !open && !still) player?.seek(0)
      open = next
      roll()
    },
  )
  return (
    <div class="film-reel" style={{ background: paper() }}>
      <Show when={!ready() && filmStill(props.film)}>{(src) => <img alt="" src={src()} />}</Show>
      <canvas ref={canvas} width="1280" height="720" class={{ "is-loading": !ready() }} />
    </div>
  )
}

export function FilmSeam(props: { film: string; open: boolean }) {
  const [used, setUsed] = createSignal(false)
  createEffect(
    () => props.open,
    (open) => {
      if (open) setUsed(true)
    },
  )
  return (
    <div class={["film-seam", { "is-open": props.open }]} aria-hidden="true" data-agent-hidden>
      <div class="film-seam-window">
        <div class="film-seam-picture">
          <Show when={used()}>
            <Reel film={props.film} open={props.open} />
          </Show>
        </div>
      </div>
      <span class="film-seam-edge" />
    </div>
  )
}

export function FilmSwitch(props: { title: string; film: boolean; onChange: (film: boolean) => void }) {
  let group: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => group,
    () => indicator,
    () => props.film,
  )
  return (
    <div ref={group} class="segmented film-switch" role="group" aria-label={`Show ${props.title} as`}>
      <span class="nav-indicator segmented-indicator" ref={indicator} aria-hidden="true" />
      <button type="button" aria-pressed={props.film ? "false" : "true"} onClick={() => props.onChange(false)}>
        UI
      </button>
      <button type="button" aria-pressed={props.film ? "true" : "false"} onClick={() => props.onChange(true)}>
        Film
      </button>
    </div>
  )
}
