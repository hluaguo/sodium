"use client"
import { useState, useId, useRef, useEffect } from "react"
import { Button } from "./button"
import { Progress } from "./progress"
import { scrollSpy, scrollToSection } from "@/lib/sodium-scroll-spy"
import type { ScrollProgressSection, ScrollProgressProps } from "@/lib/sodium-scroll-progress"
import "./scroll-progress.css"

export type { ScrollProgressSection, ScrollProgressProps }

export function ScrollProgress(props: ScrollProgressProps) {
  const prefix = useId()
  const sectionId = (index: number) => `${prefix}-section-${index}`
  const [active, setActive] = useState(sectionId(0))
  const [percent, setPercent] = useState(0)
  const viewport = useRef<HTMLDivElement>(null)
  useEffect(
    () =>
      scrollSpy(
        props.sections.map((_, index) => sectionId(index)),
        setActive,
        { root: viewport.current!, onProgress: setPercent },
      ),
    [prefix, props.sections],
  )
  return (
    <div data-slot="scroll-progress" data-sodium-block="">
      <div data-sd-scroll-progress-bar="">
        <span data-sd-scroll-progress-title="">{props.label ?? "Reading progress"}</span>
        <span data-sd-scroll-progress-value="" aria-hidden="true">
          {percent}%
        </span>
      </div>
      <Progress data-sd-scroll-progress-rail="" value={percent} aria-label="Reading progress" />
      <nav data-sd-scroll-progress-controls="" aria-label="Article sections">
        {props.sections.map((section, index) => (
          <Button
            key={index}
            size="sm"
            variant={active === sectionId(index) ? "primary" : "ghost"}
            aria-label={"Jump to " + section.title}
            aria-current={active === sectionId(index) ? "location" : undefined}
            aria-controls={sectionId(index)}
            onClick={() => scrollToSection(sectionId(index), { root: viewport.current!, focus: false })}
          >
            <span data-sd-scroll-progress-current={active === sectionId(index) ? "" : undefined}>{section.title}</span>
          </Button>
        ))}
      </nav>
      <div data-sd-scroll-progress-reader="" ref={viewport} tabIndex={0} role="region" aria-label="Article">
        {props.sections.map((section, index) => (
          <section key={index} id={sectionId(index)} data-sd-scroll-progress-section="">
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
