import { For, onSettled } from "solid-js"
import { between, clamp, createScene, glide, mix, spring } from "./scene"
import { joinJourney, travelling } from "./journey"
import "./working-wordmark.css"

const base = 740
const middles = [150, 398, 662, 838, 1002, 1252]
const tour = [1.1, 2.3, 3.5, 4.7, 5.9, 7.1]
const flaps = ["S", "4", "9", "3", "8", "S"]
const rest = [398, 602] as const
const stroke = 348 + Math.PI * 64
const there = (u: number) => (u <= 0 || u >= 1 ? 1 : u < 0.4 ? 1 - glide(u / 0.4) : spring((u - 0.4) / 0.6))
const leaves = ["upper", "lower", "falling", "landing"] as const

export function WorkingWordmark() {
  let root!: HTMLDivElement
  const parts: Record<string, SVGElement> = {}
  const part = (name: string) => (el: SVGElement) => {
    parts[name] = el
  }
  let play = () => {}

  onSettled(() => {
    const started = middles.map(() => -99)
    const at = (name: string) => parts[name]!
    let last = -1
    let begun = -1
    let now = 0
    const journey = joinJourney(root, { plumb: "in", arrive: () => scene.wake() })
    const scene = createScene(root, {
      draw({ time: clock, width, x, y, over, still }, dt) {
        if (begun < 0 && dt && (!travelling() || journey.weight() > 0.98)) begun = clock
        const time = begun < 0 ? 0 : clock - begun
        now = time
        const unit = width / 1312
        const under =
          over && !still && y > -8 * unit
            ? middles.reduce(
                (best, middle, i) =>
                  Math.abs(middle - 64 - x / unit) < Math.abs(middles[best]! - 64 - x / unit) ? i : best,
                0,
              )
            : -1
        if (under !== last && under >= 0 && time - started[under]! > 1.2) started[under] = time
        last = under
        const progress = (i: number) => {
          if (still) return 1
          const own = (time - started[i]!) / 1.2
          return own >= 0 && own < 1 ? own : clamp((time - tour[i]!) / 1.2)
        }

        const flip = progress(0)
        const live = flip > 0 && flip < 1
        const step = live ? flip * 5 : 0
        const count = Math.floor(step)
        const fall = step - count
        const from = live ? flaps[count]! : "S"
        const to = live ? flaps[count + 1]! : "S"
        const letters = { upper: to, lower: from, falling: from, landing: to }
        for (const leaf of leaves) at(`${leaf}-letter`).textContent = letters[leaf]
        const down = Math.cos((Math.min(1, fall * 2) * Math.PI) / 2)
        const up = Math.sin((clamp(fall * 2 - 1) * Math.PI) / 2)
        at("falling").setAttribute(
          "transform",
          `translate(0 602) scale(1 ${live ? down.toFixed(3) : 0}) translate(0 -602)`,
        )
        at("landing").setAttribute(
          "transform",
          `translate(0 602) scale(1 ${live ? up.toFixed(3) : 0}) translate(0 -602)`,
        )

        const dial = progress(1)
        at("dial").setAttribute("transform", `rotate(${(360 * (dial >= 1 ? 1 : spring(dial))).toFixed(1)} 398 602)`)

        const on = there(progress(2))
        at("knob").setAttribute("cx", mix(652, 682, on).toFixed(1))
        at("slot").style.fillOpacity = clamp(on).toFixed(2)

        const level = base - 276 * mix(0.16, 0.8, there(progress(3)))
        at("level").setAttribute("y", level.toFixed(1))
        at("level").setAttribute("height", (base - level).toFixed(1))
        at("grip").setAttribute("y", (level - 13).toFixed(1))

        const drawn = progress(4)
        at("ring").setAttribute("stroke-dasharray", `${stroke * (drawn <= 0 || drawn >= 1 ? 1 : glide(drawn))} 9999`)

        const wave = progress(5)
        const swing = wave <= 0 || wave >= 1 ? 0 : Math.exp(-3.2 * wave) * Math.sin(wave * 20)
        const vertex = 580 + 110 * swing
        const lean = 30 * swing
        at("chart").setAttribute(
          "d",
          `M1128 740V${464 + lean}H1204L1252 ${vertex}L1300 ${464 - lean}H1376V740H1300V${606 - lean}L1252 ${Math.min(740, vertex + 142)}L1204 ${606 + lean}V740Z`,
        )

        const next = still ? -1 : tour.findIndex((beat) => time < beat)
        const index = next < 0 ? 6 : next
        const origin = index ? [middles[index - 1]!, 442] : rest
        const target = index > 5 ? rest : [middles[index]!, 442]
        const hop = still ? 1 : index > 5 ? between(time, 7.9, 8.8) : between(time, tour[index]! - 0.6, tour[index]!)
        const lift = (index ? 80 : 40) * 4 * hop * (1 - hop)
        const dotX = mix(origin[0]!, target[0]!, hop)
        const dotY = mix(origin[1]!, target[1]!, hop) - lift
        at("dot").setAttribute("cx", dotX.toFixed(1))
        at("dot").setAttribute("cy", dotY.toFixed(1))
        journey.move({ x: (dotX - 64) * unit, y: (dotY - 464) * unit, width: 40 * unit })
        return begun < 0 ? !travelling() : !dt || time < Math.max(9, ...started.map((beat) => beat + 1.3))
      },
    })
    play = () => {
      if (scene.scene.still) return
      if (begun < 0) return
      started.forEach((_, i) => {
        started[i] = now + i * 0.13
      })
      scene.wake()
    }
    return () => {
      journey.leave()
      scene.dispose()
    }
  })

  return (
    <div class="working-wordmark" ref={root} aria-hidden="true" onClick={() => play()}>
      <svg viewBox="64 464 1312 276">
        <defs>
          <clipPath id="wordmark-tile">
            <rect x="64" y="464" width="172" height="276" rx="16" />
          </clipPath>
          <clipPath id="wordmark-upper">
            <rect x="64" y="464" width="172" height="136" />
          </clipPath>
          <clipPath id="wordmark-lower">
            <rect x="64" y="604" width="172" height="136" />
          </clipPath>
        </defs>
        <g clip-path="url(#wordmark-tile)">
          <For each={leaves}>
            {(leaf) => {
              const half = leaf === "upper" || leaf === "falling" ? "upper" : "lower"
              return (
                <g ref={part(leaf)}>
                  <g clip-path={`url(#wordmark-${half})`}>
                    <rect class="wordmark-ink" x="64" y="464" width="172" height="276" />
                    <text class="wordmark-page" x="150" y="686" text-anchor="middle" ref={part(`${leaf}-letter`)}>
                      S
                    </text>
                  </g>
                </g>
              )
            }}
          </For>
        </g>
        <circle class="wordmark-ink" cx="398" cy="602" r="138" />
        <g class="wordmark-page" ref={part("dial")}>
          <circle cx="398" cy="602" r="62" />
          <rect x="390" y="474" width="16" height="44" rx="8" />
        </g>
        <path class="wordmark-ink" d="M560 464H638A138 138 0 0 1 638 740H560Z" />
        <rect class="wordmark-dim" x="596" y="546" width="142" height="112" rx="56" />
        <rect class="wordmark-page" x="596" y="546" width="142" height="112" rx="56" ref={part("slot")} />
        <circle class="wordmark-ink" cx="682" cy="602" r="42" ref={part("knob")} />
        <rect class="wordmark-pale" x="800" y="464" width="76" height="276" />
        <rect class="wordmark-ink" x="800" y="519" width="76" height="221" ref={part("level")} />
        <rect class="wordmark-grip" x="786" y="506" width="104" height="26" rx="13" ref={part("grip")} />
        <path class="wordmark-track" d="M938 464V638A64 64 0 0 0 1066 638V464" />
        <path class="wordmark-ring" d="M938 464V638A64 64 0 0 0 1066 638V464" ref={part("ring")} />
        <path
          class="wordmark-ink"
          d="M1128 740V464H1204L1252 580L1300 464H1376V740H1300V606L1252 722L1204 606V740Z"
          ref={part("chart")}
        />
        <circle class="wordmark-dot" cx="398" cy="602" r="20" ref={part("dot")} />
      </svg>
    </div>
  )
}
