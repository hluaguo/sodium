import { createSignal, For, onSettled } from "solid-js"
import { Button } from "./button"
import "./scroll-progress.css"

import { readPosition, jump, type ScrollProgressSection, type ScrollProgressProps } from "@/lib/sodium-scroll-progress"
export type { ScrollProgressSection, ScrollProgressProps }

export function ScrollProgress(props: ScrollProgressProps) {
  const [position, setPosition] = createSignal({ percent: 0, active: 0 })
  const [jumping, setJumping] = createSignal(false)
  let viewport!: HTMLDivElement
  const update = () => setPosition(readPosition(viewport))
  onSettled(() => {
    const observer = new ResizeObserver(update)
    observer.observe(viewport)
    return () => observer.disconnect()
  })
  return (
    <div data-slot="scroll-progress" data-sodium-block="" data-jumping={jumping() ? "" : undefined}>
      <div data-sd-scroll-progress-bar="">
        <span data-sd-scroll-progress-title="">{props.label ?? "Reading progress"}</span>
        <div data-sd-scroll-progress-readout="">
          <span>
            {String(position().active + 1).padStart(2, "0")} / {String(props.sections.length).padStart(2, "0")}
          </span>
          <span aria-hidden="true">·</span>
          <span data-sd-scroll-progress-current="">{props.sections[position().active]?.title}</span>
          <span aria-hidden="true">·</span>
          <output data-sd-scroll-progress-value="">{position().percent}%</output>
        </div>
      </div>
      <div
        data-sd-scroll-progress-rail=""
        role="progressbar"
        aria-label="Reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={position().percent}
      >
        <span style={{ transform: "scaleX(" + position().percent / 100 + ")" }} />
      </div>
      <nav data-sd-scroll-progress-controls="" aria-label="Article sections">
        <For each={props.sections}>
          {(section, index) => (
            <Button
              size="sm"
              variant={position().active === index() ? "primary" : "ghost"}
              aria-label={"Jump to " + section.title}
              aria-current={position().active === index() ? "location" : undefined}
              onClick={() => {
                setJumping(true)
                jump(viewport, index())
              }}
            >
              {String(index() + 1).padStart(2, "0")}
            </Button>
          )}
        </For>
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
        tabindex="0"
        role="region"
        aria-label="Article"
      >
        <For each={props.sections}>
          {(section, index) => (
            <section data-sd-scroll-progress-section="">
              <span data-sd-scroll-progress-index="">{String(index() + 1).padStart(2, "0")}</span>
              <h2 data-slot="scroll-progress-heading">{section.title}</h2>
              <For each={section.paragraphs}>{(paragraph) => <p>{paragraph}</p>}</For>
            </section>
          )}
        </For>
      </div>
    </div>
  )
}
