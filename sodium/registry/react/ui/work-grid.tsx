"use client"
import { useEffect, useRef, useState } from "react"
import { flipKeyed } from "@/lib/sodium-flip"
import { ALL_WORK, playWhenVisible, visibleWork, workTags, type WorkGridProject } from "@/lib/sodium-work-grid"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import "./work-grid.css"

export type { WorkGridMedia, WorkGridProject } from "@/lib/sodium-work-grid"
export type WorkGridProps = {
  projects: WorkGridProject[]
  title?: string
  headingLevel?: 2 | 3 | 4
  value?: string
  defaultValue?: string
  onValueChange?: (tag: string) => void
  filter?: boolean
}

export function WorkGrid(props: WorkGridProps) {
  const Heading = `h${props.headingLevel ?? 2}` as const
  const [local, setLocal] = useState(props.defaultValue ?? ALL_WORK)
  const tags = workTags(props.projects)
  const requested = props.value ?? local
  const tag = tags.includes(requested) ? requested : ALL_WORK
  const shown = visibleWork(props.projects, tag)
  const root = useRef<HTMLElement>(null)
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => (root.current ? playWhenVisible(root.current) : undefined), [])
  const choose = (next: string) => {
    if (next === tag) return
    flipKeyed(list.current, "[data-sd-work-card]", "data-id", () => {
      if (props.value === undefined) setLocal(next)
      props.onValueChange?.(next)
      return true
    })
  }
  return (
    <section ref={root} data-slot="work-grid" aria-label={props.title ?? "Selected work"}>
      <header data-slot="work-grid-header">
        <Heading data-slot="work-grid-title">{props.title ?? "Selected work"}</Heading>
        {props.filter !== false && tags.length > 1 && (
          <SegmentedControl
            aria-label="Filter work"
            size="sm"
            value={tag}
            onValueChange={(next) => next && choose(next)}
          >
            <SegmentedControlItem value={ALL_WORK}>All</SegmentedControlItem>
            {tags.map((item) => (
              <SegmentedControlItem key={item} value={item}>
                {item}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        )}
      </header>
      {props.projects.length ? (
        <ul ref={list} data-slot="work-grid-list">
          {shown.map((project) => (
            <li key={project.id} data-sd-work-card="" data-id={project.id}>
              <a data-slot="work-grid-link" href={project.href}>
                <span data-sd-work-media="">
                  {project.media.kind === "video" ? (
                    <video
                      data-sd-work-video=""
                      src={project.media.src}
                      poster={project.media.poster}
                      aria-label={project.media.alt}
                      muted
                      loop
                      playsInline
                      preload="metadata"
                    />
                  ) : (
                    <img src={project.media.src} alt={project.media.alt} loading="lazy" />
                  )}
                </span>
                <span data-sd-work-caption="">
                  <span data-sd-work-title="">{project.title}</span>
                  {project.meta && (
                    <span data-sd-work-meta="">
                      <span aria-hidden="true">/</span> {project.meta}
                    </span>
                  )}
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p data-slot="work-grid-empty">No projects yet</p>
      )}
    </section>
  )
}
