import { createEffect, createSignal, createUniqueId, For } from "solid-js"
import { Button } from "./button"
import { Progress } from "./progress"
import { scrollSpy, scrollToSection } from "@/lib/sodium-scroll-spy"
import type { ScrollProgressSection, ScrollProgressProps } from "@/lib/sodium-scroll-progress"
import "./scroll-progress.css"

export type { ScrollProgressSection, ScrollProgressProps }

export function ScrollProgress(props: ScrollProgressProps) {
  const prefix = createUniqueId()
  const sectionId = (index: number) => `${prefix}-section-${index}`
  const [active, setActive] = createSignal(sectionId(0))
  const [percent, setPercent] = createSignal(0)
  let viewport!: HTMLDivElement
  createEffect(
    () => props.sections,
    (sections) =>
      scrollSpy(
        sections.map((_, index) => sectionId(index)),
        setActive,
        { root: viewport, onProgress: setPercent },
      ),
  )
  return (
    <div data-slot="scroll-progress" data-sodium-block="">
      <div data-sd-scroll-progress-bar="">
        <span data-sd-scroll-progress-title="">{props.label ?? "Reading progress"}</span>
        <span data-sd-scroll-progress-value="" aria-hidden="true">
          {percent()}%
        </span>
      </div>
      <Progress data-sd-scroll-progress-rail="" value={percent()} aria-label="Reading progress" />
      <nav data-sd-scroll-progress-controls="" aria-label="Article sections">
        <For each={props.sections}>
          {(section, index) => (
            <Button
              size="sm"
              variant={active() === sectionId(index()) ? "primary" : "ghost"}
              aria-label={"Jump to " + section.title}
              aria-current={active() === sectionId(index()) ? "location" : undefined}
              aria-controls={sectionId(index())}
              onClick={() => scrollToSection(sectionId(index()), { root: viewport, focus: false })}
            >
              <span data-sd-scroll-progress-current={active() === sectionId(index()) ? "" : undefined}>
                {section.title}
              </span>
            </Button>
          )}
        </For>
      </nav>
      <div data-sd-scroll-progress-reader="" ref={viewport} tabindex="0" role="region" aria-label="Article">
        <For each={props.sections}>
          {(section, index) => (
            <section id={sectionId(index())} data-sd-scroll-progress-section="">
              <h2 data-slot="scroll-progress-heading">{section.title}</h2>
              <For each={section.paragraphs}>{(paragraph) => <p>{paragraph}</p>}</For>
            </section>
          )}
        </For>
      </div>
    </div>
  )
}
