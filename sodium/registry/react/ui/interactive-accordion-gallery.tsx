"use client"
import { useState, useId, useRef } from "react"
import { Button } from "./button"
import { flipKeyed } from "@/lib/sodium-flip"
import "./interactive-accordion-gallery.css"

import {
  navigate,
  prepareGalleryExit,
  defaultPanels,
  type GalleryPanel,
  type InteractiveAccordionGalleryProps,
} from "@/lib/sodium-interactive-accordion-gallery"
export type { GalleryPanel, InteractiveAccordionGalleryProps }

export function InteractiveAccordionGallery(props: InteractiveAccordionGalleryProps) {
  const [active, setActive] = useState(0)
  const uid = useId()
  const panels = props.panels ?? defaultPanels
  const selected = Math.min(active, panels.length - 1)
  const list = useRef<HTMLDivElement>(null)
  const select = (next: number) => {
    if (next === selected) return
    flipKeyed(
      list.current,
      "[data-sd-gallery-motion]",
      "data-sd-gallery-motion",
      () => {
        prepareGalleryExit(list.current, selected, next)
        setActive(next)
        return true
      },
      { scale: true, attributes: ["data-active"] },
    )
  }
  return (
    <div data-slot="interactive-accordion-gallery" data-sodium-block="">
      <div data-sd-interactive-accordion-gallery-bar="">
        <span data-sd-interactive-accordion-gallery-title="">{props.label ?? "Studies in form"}</span>
        <span data-sd-gallery-counter="">
          {String(selected + 1).padStart(2, "0")} / {String(panels.length).padStart(2, "0")}
        </span>
      </div>
      <div data-sd-gallery-list="" ref={list}>
        {panels.map((panel, index) => (
          <section key={index} data-sd-gallery-panel={String(index)} data-active={selected === index ? "" : undefined}>
            <Button
              size="sm"
              variant="ghost"
              data-sd-gallery-trigger=""
              aria-label={panel.title}
              aria-expanded={selected === index}
              aria-controls={uid + "-panel-" + index}
              id={uid + "-trigger-" + index}
              tabIndex={selected === index ? 0 : -1}
              onClick={() => select(index)}
              onKeyDown={(event) => navigate(event.nativeEvent, index, panels.length, select)}
            >
              <span data-sd-gallery-index="" data-sd-gallery-motion={"index-" + index}>
                {String(index + 1).padStart(2, "0")}
              </span>
              <span data-sd-gallery-motion={"title-" + index}>{panel.title}</span>
            </Button>
            <div data-sd-accordion-gallery-frame="" data-sd-gallery-motion={"frame-" + index}>
              <div
                data-sd-gallery-content=""
                id={uid + "-panel-" + index}
                role="region"
                aria-labelledby={uid + "-trigger-" + index}
                aria-hidden={selected !== index}
              >
                <svg viewBox="0 0 240 240" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d={panel.path} />
                  <circle cx="120" cy="120" r="4" fill="currentColor" />
                </svg>
                <p>{panel.description}</p>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
