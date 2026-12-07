import { createSignal, For } from "solid-js"
import { Button } from "./button"
import { Switch } from "./switch"
import "./bento-showcase.css"

export type BentoShowcaseProps = { initialCount?: number }
const tiles = ["Throughput", "Switchboard", "Keypad", "Geometry"] as const
const keys = ["⌘", "K", "↵"]
const switchNames = ["Preview", "Sync"]

export function BentoShowcase(props: BentoShowcaseProps) {
  const [count, setCount] = createSignal(() => props.initialCount ?? 128)
  const [compact, setCompact] = createSignal(false)
  const [preview, setPreview] = createSignal(true)
  const [sync, setSync] = createSignal(false)
  const [key, setKey] = createSignal("K")
  const [shape, setShape] = createSignal(false)
  const [selected, setSelected] = createSignal<typeof tiles[number]>("Throughput")
  return (
    <div data-slot="bento-showcase" data-sodium-block="" data-density={compact() ? "compact" : "comfortable"}>
      <div data-sd-bento-showcase-bar="">
        <span data-sd-bento-showcase-title="">Capabilities</span>
        <div data-sd-bento-showcase-controls="" role="group" aria-label="Density">
          <Button size="sm" variant={!compact() ? "primary" : "ghost"} aria-pressed={!compact() ? "true" : "false"} onClick={() => setCompact(false)}>Comfortable</Button>
          <Button size="sm" variant={compact() ? "primary" : "ghost"} aria-pressed={compact() ? "true" : "false"} onClick={() => setCompact(true)}>Compact</Button>
        </div>
      </div>
      <div data-sd-bento-grid="">
        <section data-sd-bento-tile="" data-active={selected() === "Throughput" ? "" : undefined}>
          <span data-sd-bento-label="">Throughput</span>
          <output data-sd-bento-metric="">{count().toLocaleString("en-US")}</output>
          <div data-sd-bento-showcase-controls="">
            <Button size="sm" variant="outline" aria-label="Decrease throughput" onClick={() => setCount(n => Math.max(0, n - 8))}>−8</Button>
            <Button size="sm" variant="outline" aria-label="Increase throughput" onClick={() => setCount(n => n + 8)}>+8</Button>
          </div>
        </section>
        <section data-sd-bento-tile="" data-active={selected() === "Switchboard" ? "" : undefined}>
          <span data-sd-bento-label="">Switchboard</span>
          <label data-sd-bento-switch=""><span>{switchNames[0]}</span><Switch size="sm" checked={preview()} onCheckedChange={setPreview} /></label>
          <label data-sd-bento-switch=""><span>{switchNames[1]}</span><Switch size="sm" checked={sync()} onCheckedChange={setSync} /></label>
        </section>
        <section data-sd-bento-tile="" data-active={selected() === "Keypad" ? "" : undefined}>
          <span data-sd-bento-label="">Keypad</span>
          <div data-sd-bento-showcase-controls="">
            <For each={keys}>{item => <Button size="sm" variant={item === key() ? "primary" : "outline"} aria-label={"Key " + item} aria-pressed={item === key() ? "true" : "false"} onClick={() => setKey(item)}>{item}</Button>}</For>
          </div>
          <output data-sd-bento-key="">Last key · {key()}</output>
        </section>
        <section data-sd-bento-tile="" data-active={selected() === "Geometry" ? "" : undefined}>
          <span data-sd-bento-label="">Geometry</span>
          <svg data-sd-bento-art="" data-shape={shape() ? "circle" : "square"} viewBox="0 0 144 80" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <rect x="36" y="4" width="72" height="72" rx="8" opacity=".2" />
            <rect x="48" y="16" width="48" height="48" rx={shape() ? 24 : 4} />
            <path d="M36 40h72M72 4v72" opacity=".45" />
            <circle cx="72" cy="40" r="8" fill="currentColor" />
          </svg>
          <Button size="sm" variant="outline" onClick={() => setShape(v => !v)}>Change shape</Button>
        </section>
      </div>
      <div data-sd-bento-inspector="">
        <span>Inspect</span>
        <div data-sd-bento-showcase-controls="" role="group" aria-label="Inspect tile">
          <For each={tiles}>{tile => <Button size="sm" variant={selected() === tile ? "primary" : "ghost"} aria-label={"Inspect " + tile} aria-pressed={selected() === tile ? "true" : "false"} onClick={() => setSelected(tile)}>{tile}</Button>}</For>
        </div>
      </div>
    </div>
  )
}
