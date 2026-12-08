"use client"
import { useState, useRef } from "react"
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
  const [count, setCount] = useState(() => props.initialCount ?? 128)
  const [compact, setCompact] = useState(false)
  const [preview, setPreview] = useState(true)
  const [sync, setSync] = useState(false)
  const [key, setKey] = useState("K")
  const [shape, setShape] = useState(false)
  const [selected, setSelected] = useState<(typeof tiles)[number]>("Throughput")
  const root = useRef<HTMLDivElement>(null)
  const changeDensity = (next: boolean) => {
    if (next === compact) return
    flipKeyed(
      root.current,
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
    <div ref={root} data-slot="bento-showcase" data-sodium-block="" data-density={compact ? "compact" : "comfortable"}>
      <div data-sd-bento-showcase-bar="">
        <span data-sd-bento-showcase-title="">Capabilities</span>
        <div data-sd-bento-showcase-controls="" data-sd-bento-density="" role="group" aria-label="Density">
          <Button
            size="sm"
            variant={!compact ? "primary" : "ghost"}
            aria-pressed={!compact}
            onClick={() => changeDensity(false)}
          >
            Comfortable
          </Button>
          <Button
            size="sm"
            variant={compact ? "primary" : "ghost"}
            aria-pressed={compact}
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
          data-active={selected === "Throughput" ? "" : undefined}
        >
          <span data-sd-bento-label="">Throughput</span>
          <output data-sd-bento-metric="">{count.toLocaleString("en-US")}</output>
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
          data-active={selected === "Switchboard" ? "" : undefined}
        >
          <span data-sd-bento-label="">Switchboard</span>
          <label data-sd-bento-switch="">
            <span>{switchNames[0]}</span>
            <Switch size="sm" checked={preview} onCheckedChange={setPreview} />
          </label>
          <label data-sd-bento-switch="">
            <span>{switchNames[1]}</span>
            <Switch size="sm" checked={sync} onCheckedChange={setSync} />
          </label>
        </section>
        <section
          data-sd-bento-tile=""
          data-sd-bento-frame="Keypad"
          data-active={selected === "Keypad" ? "" : undefined}
        >
          <span data-sd-bento-label="">Keypad</span>
          <div data-sd-bento-showcase-controls="">
            {keys.map((item) => (
              <Button
                key={item}
                size="sm"
                variant={item === key ? "primary" : "outline"}
                aria-label={"Key " + item}
                aria-pressed={item === key}
                onClick={() => setKey(item)}
              >
                <span data-sd-bento-keycap="">{item}</span>
              </Button>
            ))}
          </div>
          <output data-sd-bento-key="">Last key · {key}</output>
        </section>
        <section
          data-sd-bento-tile=""
          data-sd-bento-frame="Geometry"
          data-active={selected === "Geometry" ? "" : undefined}
        >
          <span data-sd-bento-label="">Geometry</span>
          <svg
            data-sd-bento-art=""
            data-shape={shape ? "circle" : "square"}
            viewBox="0 0 96 96"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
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
          {tiles.map((tile) => (
            <Button
              key={tile}
              size="sm"
              variant="ghost"
              aria-label={"Inspect " + tile}
              aria-pressed={selected === tile}
              onClick={() => setSelected(tile)}
            >
              {tile}
            </Button>
          ))}
        </div>
        <output data-sd-bento-detail="">{details[selected]}</output>
      </div>
    </div>
  )
}
