import type { JSX } from "@solidjs/web"
import { For, Show } from "solid-js"
import { createParts } from "@ui-sdk/solid/primitive"
import { projectIndexPrimitive, type ProjectIndexOptions } from "@/lib/sodium-project-index"
import "./project-index.css"

export type { ProjectIndexItem } from "@/lib/sodium-project-index"
export type ProjectIndexProps = ProjectIndexOptions & { label?: string; style?: JSX.CSSProperties }
const { Root, Link } = createParts(projectIndexPrimitive, { root: "section", link: "a" })

/** Native project links with one stationary desktop preview and persistent touch thumbnails. */
export function ProjectIndex(props: ProjectIndexProps) {
  return (
    <Root
      style={props.style}
      projects={props.projects}
      value={props.value}
      defaultValue={props.defaultValue}
      onValueChange={props.onValueChange}
      aria-label={props.label ?? "Project index"}
    >
      {(state) => (
        <Show when={props.projects.length > 0} fallback={<p data-slot="project-index-empty">No projects</p>}>
          <div data-slot="project-index-layout">
            <ul data-slot="project-index-list">
              <For each={props.projects}>
                {(project) => (
                  <li>
                    <Link value={project.id} href={project.href}>
                      <img data-sd-project-thumb="" src={project.image.src} alt={project.image.alt} />
                      <span data-sd-project-text="">
                        <span data-sd-project-title="">{project.title}</span>
                        <Show when={project.detail}>
                          <span data-sd-project-detail="">{project.detail}</span>
                        </Show>
                      </span>
                      <svg
                        data-sd-project-arrow=""
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        aria-hidden="true"
                      >
                        <path d="M4 12 12 4M4 4h8v8" stroke-linecap="round" stroke-linejoin="round" />
                      </svg>
                    </Link>
                  </li>
                )}
              </For>
            </ul>
            <div
              data-slot="project-index-preview"
              role="img"
              aria-label={props.projects.find((project) => project.id === state.value)?.image.alt || "Project artwork"}
            >
              <For each={props.projects}>
                {(project) => (
                  <img
                    data-sd-project-art=""
                    data-visible={state.value === project.id ? "" : undefined}
                    src={project.image.src}
                    alt=""
                    aria-hidden="true"
                  />
                )}
              </For>
            </div>
          </div>
        </Show>
      )}
    </Root>
  )
}
