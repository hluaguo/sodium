import { createSignal, For, onSettled } from "solid-js"
import { byId, link, posterURL } from "../../frames/kit/library/catalog"
import { ArrowIcon, ArrowRightIcon } from "../lib/icons"
import { between, clamp, createScene, glide, mix, spring } from "../lib/scene"
import "./billboard.css"

const bills = [
  "swiss-numeral",
  "sea-chart",
  "loudhailer",
  "fillmore",
  "instant-sole",
  "ocean-liner",
  "page-turn",
  "letter-overlap",
].map((id) => byId.get(id)!)
const slats = 24
const travel = 1.5

export function Billboard() {
  let view!: HTMLDivElement
  let scene: ReturnType<typeof createScene>
  let turnFrom: (x: number) => void = () => undefined
  const [current, setCurrent] = createSignal(0)
  onSettled(() => {
    const prisms = Array.from(view.querySelectorAll<HTMLElement>(".billboard-slat"))
    const sides = prisms.map((prism) => Array.from(prism.children) as HTMLElement[])
    const shades = sides.map((faces) => faces.map((face) => face.firstElementChild as HTMLElement))
    let turns = 0
    let began = -1
    let origin = 0
    let touched = false
    let radius = 0
    let waited = 0
    const post = (face: number, bill: number) => {
      const image = `url("${posterURL(bills[bill % bills.length]!.id)}")`
      for (const faces of sides) faces[face]!.style.backgroundImage = image
    }
    const turn = (x: number, time: number) => {
      if (began >= 0) return
      origin = x
      began = time
      setCurrent((turns + 1) % bills.length)
    }
    turnFrom = (x) => {
      touched = true
      if (scene.scene.still) {
        turns++
        post(turns % 3, turns)
        setCurrent(turns % bills.length)
      } else turn(x, scene.scene.time)
      scene.wake()
    }
    scene = createScene(view, {
      resize({ width, height }) {
        const count = width < 760 ? 12 : slats
        const slat = width / count
        const scale = Math.max(width / 1600, height / 900)
        radius = slat / (2 * Math.sqrt(3))
        for (const [i, prism] of prisms.entries()) {
          prism.hidden = i >= count
          prism.style.width = slat + "px"
          prism.style.left = i * slat + "px"
          for (const [k, face] of sides[i]!.entries()) {
            face.style.transform = `rotateY(${k * 120}deg) translateZ(${radius}px)`
            face.style.backgroundSize = `${1600 * scale}px ${900 * scale}px`
            face.style.backgroundPosition = `${(width - 1600 * scale) / 2 - i * slat}px ${(height - 900 * scale) / 2}px`
          }
        }
        for (const k of [0, 1, 2]) post((turns + k) % 3, turns + k)
      },
      draw({ width, time, x, over }, dt) {
        const count = width < 760 ? 12 : slats
        const slat = width / count
        waited = over ? 0 : waited + dt
        if (!touched && began < 0 && turns < 3 && waited > (turns ? 3.4 : 1.2)) turn(turns % 2 ? width : 0, time)
        const age = began < 0 ? 0 : (time - began) / travel
        let leaning = false
        for (let i = 0; i < count; i++) {
          const middle = (i + 0.5) * slat
          const delay = (Math.abs(middle - origin) / width) * 0.42
          const u = between(age, delay, delay + 0.56)
          const lean = over && began < 0 ? 26 * Math.exp(-(((middle - x) / (slat * 1.7)) ** 2)) : 0
          const angle = -120 * (turns + mix(glide(u), spring(u), u)) + (middle < x ? lean : -lean)
          if (lean > 0.1) leaning = true
          prisms[i]!.style.transform = `translateZ(${-radius}px) rotateY(${angle}deg)`
          for (const [k, shade] of shades[i]!.entries())
            shade.style.opacity = String(clamp(1 - Math.cos(((angle + k * 120) * Math.PI) / 180)) * 0.86)
        }
        if (age >= 1) {
          turns++
          began = -1
          waited = 0
          post((turns + 1) % 3, turns + 1)
        }
        return began >= 0 || leaning || (!touched && turns < 3)
      },
    })
    return () => scene.dispose()
  })
  return (
    <section class="billboard" aria-label="Featured films" data-agent-hidden>
      <div
        class="billboard-view"
        ref={view}
        onClick={(event) => turnFrom(event.clientX - event.currentTarget.getBoundingClientRect().left)}
      >
        <For each={Array.from({ length: slats })}>
          {() => (
            <div class="billboard-slat" aria-hidden="true">
              <span>
                <i />
              </span>
              <span>
                <i />
              </span>
              <span>
                <i />
              </span>
            </div>
          )}
        </For>
      </div>
      <div class="billboard-controls">
        <a href={link(bills[current()]!)}>
          {bills[current()]!.name} <ArrowIcon />
        </a>
        <button type="button" aria-label="Turn to the next film" onClick={() => turnFrom(view.clientWidth)}>
          <ArrowRightIcon />
        </button>
      </div>
    </section>
  )
}
