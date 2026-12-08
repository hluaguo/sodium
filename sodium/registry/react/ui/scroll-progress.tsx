"use client"
import { useState, useRef, useEffect } from "react"
import { Button } from "./button"
import "./scroll-progress.css"

import { readPosition, jump, type ScrollProgressSection, type ScrollProgressProps } from "@/lib/sodium-scroll-progress"
export type { ScrollProgressSection, ScrollProgressProps }

export function ScrollProgress(props: ScrollProgressProps) {
  const [position, setPosition] = useState({ percent: 0, active: 0 })
  const [jumping, setJumping] = useState(false)
  const viewport = useRef<HTMLDivElement>(null)
  const update = () => setPosition(readPosition(viewport.current!))
  useEffect(() => {
    const observer = new ResizeObserver(update)
    observer.observe(viewport.current!)
    return () => observer.disconnect()
  }, [])
  return (
    <div data-slot="scroll-progress" data-sodium-block="" data-jumping={jumping ? "" : undefined}>
      <div data-sd-scroll-progress-bar="">
        <span data-sd-scroll-progress-title="">{props.label ?? "Reading progress"}</span>
        <div data-sd-scroll-progress-readout="">
          <span>
            {String(position.active + 1).padStart(2, "0")} / {String(props.sections.length).padStart(2, "0")}
          </span>
          <span aria-hidden="true">·</span>
          <span data-sd-scroll-progress-current="">{props.sections[position.active]?.title}</span>
          <span aria-hidden="true">·</span>
          <output data-sd-scroll-progress-value="">{position.percent}%</output>
        </div>
      </div>
      <div
        data-sd-scroll-progress-rail=""
        role="progressbar"
        aria-label="Reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={position.percent}
      >
        <span style={{ transform: "scaleX(" + position.percent / 100 + ")" }} />
      </div>
      <nav data-sd-scroll-progress-controls="" aria-label="Article sections">
        {props.sections.map((section, index) => (
          <Button
            key={index}
            size="sm"
            variant={position.active === index ? "primary" : "ghost"}
            aria-label={"Jump to " + section.title}
            aria-current={position.active === index ? "location" : undefined}
            onClick={() => {
              setJumping(true)
              jump(viewport.current!, index)
            }}
          >
            {String(index + 1).padStart(2, "0")}
          </Button>
        ))}
      </nav>
      <div
        data-sd-scroll-progress-reader=""
        ref={viewport}
        onScroll={update}
        onWheel={() => setJumping(false)}
        onPointerDown={() => setJumping(false)}
        onKeyDown={(event) => {
          if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) setJumping(false)
        }}
        tabIndex={0}
        role="region"
        aria-label="Article"
      >
        {props.sections.map((section, index) => (
          <section key={index} data-sd-scroll-progress-section="">
            <span data-sd-scroll-progress-index="">{String(index + 1).padStart(2, "0")}</span>
            <h2 data-slot="scroll-progress-heading">{section.title}</h2>
            {section.paragraphs.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}
