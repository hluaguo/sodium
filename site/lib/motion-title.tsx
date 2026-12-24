import { createSignal, For, onSettled, Show } from "solid-js"
import { between, createScene, follow, mix, settle } from "./scene"
import "./motion-title.css"

export type TitlePicture = { src: string; href: string; title: string }

export function MotionTitle(props: { title: string; pictures?: TitlePicture[] }) {
  let root!: HTMLDivElement
  let pane: HTMLAnchorElement | undefined
  let scene: ReturnType<typeof createScene>
  const [shown, setShown] = createSignal(0)
  const pictures = () => props.pictures ?? []
  const letters = () => Array.from(props.title)
  const cut = () => Math.ceil(letters().length / 2)
  onSettled(() => {
    const glyphs = Array.from(root.querySelectorAll<HTMLElement>("[data-letter]"))
    const total = pictures().length
    let spots: number[] = []
    let heat = 0
    let waited = 0
    let turns = 1
    scene = createScene(root, {
      resize() {
        const left = root.getBoundingClientRect().left
        spots = glyphs.map((glyph) => {
          const box = glyph.getBoundingClientRect()
          return box.left - left + box.width / 2
        })
      },
      draw({ time, x, over, still, height }, dt) {
        const open = total ? (still ? 1 : settle(between(time, 0.15, 1.35))) : 0
        heat = still ? 0 : follow(heat, over ? 1 : 0, dt || 1, 9)
        for (const [i, glyph] of glyphs.entries()) {
          const wave = 40 * heat * Math.exp(-(((spots[i]! - x) / Math.max(70, height)) ** 2))
          glyph.style.fontStretch = Math.min(125, mix(100, total ? 74 : 92, open || heat) + wave).toFixed(1) + "%"
        }
        if (pane) pane.style.maxWidth = open * 100 + "%"
        waited += dt
        if (!still && turns < total && waited > 2.4) {
          waited = 0
          turns++
          setShown((n) => (n + 1) % total)
        }
        return time < 1.4 || turns < total || over || heat > 0
      },
    })
    return () => scene.dispose()
  })
  const half = (from: number, to?: number) => (
    <span class="title-letters" aria-hidden="true">
      <For each={letters().slice(from, to)}>{(letter) => <span data-letter="">{letter}</span>}</For>
    </span>
  )
  return (
    <div class="motion-title" ref={root} onPointerEnter={() => scene.refit()}>
      <h1 class="showcase-title sr-only">{props.title}</h1>
      {half(0, cut())}
      <Show when={pictures().length}>
        <a
          class="title-window"
          ref={pane}
          href={pictures()[shown()]!.href}
          aria-label={"Open " + pictures()[shown()]!.title}
        >
          <For each={pictures()}>
            {(picture, i) => (
              <img
                fetchpriority={i() === 0 ? "high" : "low"}
                src={picture.src}
                alt=""
                data-place={i() === shown() ? "now" : (i() + 1) % pictures().length === shown() ? "gone" : "next"}
              />
            )}
          </For>
        </a>
      </Show>
      {half(cut())}
    </div>
  )
}
