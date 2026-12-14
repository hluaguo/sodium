import { Dynamic } from "@solidjs/web"
import { createSignal, For, Show } from "solid-js"
import { flipKeyed } from "@/lib/sodium-flip"
import { ALL_WORK, visibleWork, workTags, type WorkGridProject } from "@/lib/sodium-work-grid"
import { MediaLink } from "./media-link"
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
  const [local, setLocal] = createSignal(() => props.defaultValue ?? ALL_WORK)
  const tag = () => props.value ?? local()
  const tags = () => workTags(props.projects)
  const shown = () => visibleWork(props.projects, tags().includes(tag()) ? tag() : ALL_WORK)
  let list: HTMLUListElement | undefined
  const choose = (next: string) => {
    if (next === tag()) return
    flipKeyed(list, "[data-sd-work-card]", "data-id", () => {
      if (props.value === undefined) setLocal(next)
      props.onValueChange?.(next)
      return true
    })
  }
  return (
    <section data-slot="work-grid" aria-label={props.title ?? "Selected work"}>
      <header data-slot="work-grid-header">
        <Dynamic component={`h${props.headingLevel ?? 2}` as const} data-slot="work-grid-title">
          {props.title ?? "Selected work"}
        </Dynamic>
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
                <MediaLink href={project.href} title={project.title} meta={project.meta} media={project.media} />
              </li>
            )}
          </For>
        </ul>
      </Show>
    </section>
  )
}
