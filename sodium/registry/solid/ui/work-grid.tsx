import { createSignal, For, onSettled, Show } from "solid-js"
import { flipKeyed } from "@/lib/sodium-flip"
import { ALL_WORK, playWhenVisible, visibleWork, workTags, type WorkGridProject } from "@/lib/sodium-work-grid"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import "./work-grid.css"

export type { WorkGridMedia, WorkGridProject } from "@/lib/sodium-work-grid"
export type WorkGridProps = {
  projects: WorkGridProject[]
  /** Section heading. Default "Selected work". */
  title?: string
  /** Controlled tag filter; "all" shows every project. */
  value?: string
  defaultValue?: string
  onValueChange?: (tag: string) => void
  /** Show the tag filter when projects have tags. Default true. */
  filter?: boolean
}

/** Projects as captioned artwork in a responsive grid, filtered by tag. */
export function WorkGrid(props: WorkGridProps) {
  const [local, setLocal] = createSignal(() => props.defaultValue ?? ALL_WORK)
  const tag = () => props.value ?? local()
  const tags = () => workTags(props.projects)
  const shown = () => visibleWork(props.projects, tags().includes(tag()) ? tag() : ALL_WORK)
  let root!: HTMLElement
  let list: HTMLUListElement | undefined
  onSettled(() => playWhenVisible(root))
  const choose = (next: string) => {
    if (next === tag()) return
    flipKeyed(list, "[data-sd-work-card]", "data-id", () => {
      if (props.value === undefined) setLocal(next)
      props.onValueChange?.(next)
      return true
    })
  }
  return (
    <section ref={root} data-slot="work-grid" aria-label={props.title ?? "Selected work"}>
      <header data-slot="work-grid-header">
        <h2>{props.title ?? "Selected work"}</h2>
        <Show when={props.filter !== false && tags().length > 1}>
          <SegmentedControl
            aria-label="Filter work"
            size="sm"
            value={tags().includes(tag()) ? tag() : ALL_WORK}
            onValueChange={(next) => next && choose(next)}
          >
            <SegmentedControlItem value={ALL_WORK}>All</SegmentedControlItem>
            <For each={tags()}>{(item) => <SegmentedControlItem value={item}>{item}</SegmentedControlItem>}</For>
          </SegmentedControl>
        </Show>
      </header>
      <Show when={props.projects.length} fallback={<p data-slot="work-grid-empty">No projects yet</p>}>
        <ul ref={list} data-slot="work-grid-list">
          <For each={shown()}>
            {(project) => (
              <li data-sd-work-card="" data-id={project.id}>
                <a data-slot="work-grid-link" href={project.href}>
                  <span data-sd-work-media="">
                    <Show
                      when={project.media.kind === "video" && project.media}
                      fallback={<img src={project.media.src} alt={project.media.alt} loading="lazy" />}
                    >
                      {(video) => (
                        <video
                          data-sd-work-video=""
                          src={video().src}
                          poster={video().poster}
                          aria-label={video().alt}
                          muted
                          loop
                          playsinline
                          preload="metadata"
                        />
                      )}
                    </Show>
                  </span>
                  <span data-sd-work-caption="">
                    <span data-sd-work-title="">{project.title}</span>
                    <Show when={project.meta}>
                      <span data-sd-work-meta="">
                        <span aria-hidden="true">/</span> {project.meta}
                      </span>
                    </Show>
                  </span>
                </a>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </section>
  )
}
