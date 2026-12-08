import { createSignal, For } from "solid-js"
import { Button } from "./button"
import { Switch } from "./switch"
import { flipKeyed } from "@/lib/sodium-flip"
import "./bento-showcase.css"

export type BentoShowcaseProps = { initialCount?: number }
const tiles = ["Throughput", "Switchboard", "Keypad", "Geometry"] as const
const keys = ["⌘", "K", "↵"]
const switchNames = ["Preview", "Sync"]
const details = {
  Throughput: "Adjust the count in increments of eight.",
  Switchboard: "Control preview and sync independently.",
  Keypad: "Choose a key to record the last input.",
  Geometry: "Alternate between square and circular forms.",
}

export function BentoShowcase(props: BentoShowcaseProps) {
  const [count, setCount] = createSignal(() => props.initialCount ?? 128)
  const [compact, setCompact] = createSignal(false)
  const [preview, setPreview] = createSignal(true)
  const [sync, setSync] = createSignal(false)
  const [key, setKey] = createSignal("K")
  const [shape, setShape] = createSignal(false)
  const [selected, setSelected] = createSignal<(typeof tiles)[number]>("Throughput")
  let root!: HTMLDivElement
  const changeDensity = (next: boolean) => {
    if (next === compact()) return
    flipKeyed(
      root,
      "[data-sd-bento-frame]",
      "data-sd-bento-frame",
      () => {
        setCompact(next)
        return true
      },
      { scale: true, attributes: ["data-density"] },
    )
  }
  return (
    <div
      ref={root}
      data-slot="bento-showcase"
      data-sodium-block=""
      data-density={compact() ? "compact" : "comfortable"}
    >
      <div data-sd-bento-showcase-bar="">
        <span data-sd-bento-showcase-title="">Capabilities</span>
        <div data-sd-bento-showcase-controls="" data-sd-bento-density="" role="group" aria-label="Density">
          <Button
            size="sm"
            variant={!compact() ? "primary" : "ghost"}
            aria-pressed={!compact() ? "true" : "false"}
            onClick={() => changeDensity(false)}
          >
            Comfortable
          </Button>
          <Button
            size="sm"
            variant={compact() ? "primary" : "ghost"}
            aria-pressed={compact() ? "true" : "false"}
            onClick={() => changeDensity(true)}
          >
            Compact
          </Button>
        </div>
      </div>
      <div data-sd-bento-grid="">
        <section
          data-sd-bento-tile=""
          data-sd-bento-frame="Throughput"
          data-active={selected() === "Throughput" ? "" : undefined}
        >
          <span data-sd-bento-label="">Throughput</span>
          <output data-sd-bento-metric="">{count().toLocaleString("en-US")}</output>
          <div data-sd-bento-showcase-controls="">
            <Button
              size="sm"
              variant="outline"
              aria-label="Decrease throughput"
              onClick={() => setCount((n) => Math.max(0, n - 8))}
            >
              −8
            </Button>
            <Button size="sm" variant="outline" aria-label="Increase throughput" onClick={() => setCount((n) => n + 8)}>
              +8
            </Button>
          </div>
        </section>
        <section
          data-sd-bento-tile=""
          data-sd-bento-frame="Switchboard"
          data-active={selected() === "Switchboard" ? "" : undefined}
        >
          <span data-sd-bento-label="">Switchboard</span>
          <label data-sd-bento-switch="">
            <span>{switchNames[0]}</span>
            <Switch size="sm" checked={preview()} onCheckedChange={setPreview} />
          </label>
          <label data-sd-bento-switch="">
            <span>{switchNames[1]}</span>
            <Switch size="sm" checked={sync()} onCheckedChange={setSync} />
          </label>
        </section>
        <section
          data-sd-bento-tile=""
          data-sd-bento-frame="Keypad"
          data-active={selected() === "Keypad" ? "" : undefined}
        >
          <span data-sd-bento-label="">Keypad</span>
          <div data-sd-bento-showcase-controls="">
            <For each={keys}>
              {(item) => (
                <Button
                  size="sm"
                  variant={item === key() ? "primary" : "outline"}
                  aria-label={"Key " + item}
                  aria-pressed={item === key() ? "true" : "false"}
                  onClick={() => setKey(item)}
                >
                  <span data-sd-bento-keycap="">{item}</span>
                </Button>
              )}
            </For>
          </div>
          <output data-sd-bento-key="">Last key · {key()}</output>
        </section>
        <section
          data-sd-bento-tile=""
          data-sd-bento-frame="Geometry"
          data-active={selected() === "Geometry" ? "" : undefined}
        >
          <span data-sd-bento-label="">Geometry</span>
          <svg
            data-sd-bento-art=""
            data-shape={shape() ? "circle" : "square"}
            viewBox="0 0 96 96"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            aria-hidden="true"
          >
            <rect x="6" y="6" width="84" height="84" rx="8" opacity=".28" />
            <path d="M6 48h84M48 6v84M6 6l84 84M90 6 6 90" opacity=".25" />
            <rect data-sd-bento-square="" x="22" y="22" width="52" height="52" rx="4" />
            <circle data-sd-bento-circle="" cx="48" cy="48" r="32" />
            <circle cx="48" cy="48" r="4" fill="currentColor" />
          </svg>
          <Button size="sm" variant="outline" onClick={() => setShape((v) => !v)}>
            Change shape
          </Button>
        </section>
      </div>
      <div data-sd-bento-inspector="" data-sd-bento-frame="inspector">
        <div data-sd-bento-showcase-controls="" data-sd-bento-inspect-tabs="" role="group" aria-label="Inspect tile">
          <For each={tiles}>
            {(tile) => (
              <Button
                size="sm"
                variant="ghost"
                aria-label={"Inspect " + tile}
                aria-pressed={selected() === tile ? "true" : "false"}
                onClick={() => setSelected(tile)}
              >
                {tile}
              </Button>
            )}
          </For>
        </div>
        <output data-sd-bento-detail="">{details[selected()]}</output>
      </div>
    </div>
  )
}
