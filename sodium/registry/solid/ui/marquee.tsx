import { createSignal, For, onSettled } from "solid-js"
import { observeMarquee } from "@/lib/sodium-marquee"
import { Button } from "./button"
import "./marquee.css"

export type MarqueeProps = {
  items?: readonly string[]
  label?: string
}
const defaultItems = ["Structure", "Rhythm", "Form", "Balance", "Contrast", "Space"]
const speeds = ["Slow", "Normal", "Fast"] as const
type Speed = (typeof speeds)[number]

export function Marquee(props: MarqueeProps) {
  const [paused, setPaused] = createSignal(false)
  const [reverse, setReverse] = createSignal(false)
  const [speed, setSpeed] = createSignal<Speed>("Normal")
  let root!: HTMLDivElement
  onSettled(() => observeMarquee(root))
  return (
    <div
      ref={root}
      data-slot="marquee"
      data-sodium-block=""
      data-paused={paused() ? "" : undefined}
      data-direction={reverse() ? "reverse" : "forward"}
      data-speed={speed().toLowerCase()}
    >
      <div data-sd-marquee-bar="">
        <span data-sd-marquee-title="">{props.label ?? "Design vocabulary"}</span>
        <Button size="sm" variant="outline" data-sd-marquee-pause="" onClick={() => setPaused((v) => !v)}>
          {paused() ? "Resume" : "Pause"}
        </Button>
      </div>
      <div data-sd-marquee-window="">
        <div data-sd-marquee-track="">
          <For each={[0, 1]}>
            {(copy) => (
              <div data-sd-marquee-group="" aria-hidden={copy === 1 ? "true" : undefined}>
                <For each={props.items ?? defaultItems}>
                  {(item, index) => (
                    <div data-sd-marquee-item="">
                      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                        <rect x="5" y="5" width="22" height="22" rx={(index() % 3) * 5} />
                        <path d={index() % 2 ? "M5 16h22M16 5v22" : "M5 5l22 22M27 5 5 27"} />
                      </svg>
                      <span>{item}</span>
                    </div>
                  )}
                </For>
              </div>
            )}
          </For>
        </div>
      </div>
      <div data-sd-marquee-bar="">
        <div data-sd-marquee-controls="" role="group" aria-label="Direction">
          <Button
            size="sm"
            variant={!reverse() ? "primary" : "ghost"}
            aria-pressed={!reverse() ? "true" : "false"}
            onClick={() => setReverse(false)}
          >
            Forward
          </Button>
          <Button
            size="sm"
            variant={reverse() ? "primary" : "ghost"}
            aria-pressed={reverse() ? "true" : "false"}
            onClick={() => setReverse(true)}
          >
            Reverse
          </Button>
        </div>
        <div data-sd-marquee-controls="" role="group" aria-label="Speed">
          <For each={speeds}>
            {(item) => (
              <Button
                size="sm"
                variant={speed() === item ? "primary" : "ghost"}
                aria-pressed={speed() === item ? "true" : "false"}
                onClick={() => setSpeed(item)}
              >
                {item}
              </Button>
            )}
          </For>
        </div>
      </div>
    </div>
  )
}
