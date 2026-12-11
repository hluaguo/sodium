"use client"
import { useEffect, useRef, useState } from "react"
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
  const [paused, setPaused] = useState(false)
  const [reverse, setReverse] = useState(false)
  const [speed, setSpeed] = useState<Speed>("Normal")
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => (root.current ? observeMarquee(root.current) : undefined), [])
  return (
    <div
      ref={root}
      data-slot="marquee"
      data-sodium-block=""
      data-paused={paused ? "" : undefined}
      data-direction={reverse ? "reverse" : "forward"}
      data-speed={speed.toLowerCase()}
    >
      <div data-sd-marquee-bar="">
        <span data-sd-marquee-title="">{props.label ?? "Design vocabulary"}</span>
        <Button size="sm" variant="outline" data-sd-marquee-pause="" onClick={() => setPaused((v) => !v)}>
          {paused ? "Resume" : "Pause"}
        </Button>
      </div>
      <div data-sd-marquee-window="">
        <div data-sd-marquee-track="">
          {[0, 1].map((copy) => (
            <div key={copy} data-sd-marquee-group="" aria-hidden={copy === 1 ? "true" : undefined}>
              {(props.items ?? defaultItems).map((item, index) => (
                <div key={index} data-sd-marquee-item="">
                  <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <rect x="5" y="5" width="22" height="22" rx={(index % 3) * 5} />
                    <path d={index % 2 ? "M5 16h22M16 5v22" : "M5 5l22 22M27 5 5 27"} />
                  </svg>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div data-sd-marquee-bar="">
        <div data-sd-marquee-controls="" role="group" aria-label="Direction">
          <Button
            size="sm"
            variant={!reverse ? "primary" : "ghost"}
            aria-pressed={!reverse}
            onClick={() => setReverse(false)}
          >
            Forward
          </Button>
          <Button
            size="sm"
            variant={reverse ? "primary" : "ghost"}
            aria-pressed={reverse}
            onClick={() => setReverse(true)}
          >
            Reverse
          </Button>
        </div>
        <div data-sd-marquee-controls="" role="group" aria-label="Speed">
          {speeds.map((item) => (
            <Button
              key={item}
              size="sm"
              variant={speed === item ? "primary" : "ghost"}
              aria-pressed={speed === item}
              onClick={() => setSpeed(item)}
            >
              {item}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}
