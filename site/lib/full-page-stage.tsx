import { createEffect, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { previewHref, type RegistryItem } from "./catalog.ts"
import { ArrowIcon } from "./icons"
import { theme } from "./theme"
import "./full-page-stage.css"

export function ExpandIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M10 2.5h3.5V6M13.5 2.5 9.5 6.5M6 13.5H2.5V10M2.5 13.5l4-4" />
    </svg>
  )
}

export function CollapseIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M9.5 6.5V3m0 3.5H13m-3.5 0 4-4M6.5 9.5V13m0-3.5H3m3.5 0-4 4" />
    </svg>
  )
}

export function FullPageStage(props: {
  expanded: boolean
  item: Pick<RegistryItem, "name" | "title" | "viewport">
  settings?: string
  onClose: () => void
  children: JSX.Element
}) {
  let closeButton: HTMLButtonElement | undefined
  createEffect(
    () => props.expanded,
    (open) => {
      if (!open) return
      document.documentElement.dataset.templateExpanded = ""
      const frame = requestAnimationFrame(() => closeButton?.focus())
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== "Escape" || event.defaultPrevented) return
        if (
          document.querySelector(
            '[data-slot="dialog-content"][data-open], [data-slot="alert-dialog-content"][data-open], [data-slot="select-content"][data-open], [data-slot="menu-content"][data-open], [data-slot="popover-content"][data-open]',
          )
        )
          return
        event.preventDefault()
        props.onClose()
      }
      window.addEventListener("keydown", onKeyDown)
      return () => {
        cancelAnimationFrame(frame)
        window.removeEventListener("keydown", onKeyDown)
        delete document.documentElement.dataset.templateExpanded
      }
    },
  )

  return (
    <div
      class="full-page-host"
      data-expanded={props.expanded ? "" : undefined}
      role={props.expanded ? "region" : undefined}
      aria-label={props.expanded ? `${props.item.title} full page` : undefined}
    >
      <Show when={props.expanded}>
        <div class="full-page-bar" data-agent-hidden>
          <span class="full-page-title">
            {props.item.title}
            <Show when={props.item.viewport === "desktop"}>
              <span class="desktop-badge">Desktop</span>
            </Show>
          </span>
          <div class="full-page-actions">
            <a
              class="full-page-action"
              href={previewHref(props.item.name, theme()) + (props.settings ?? "")}
              target="_blank"
              rel="noopener"
            >
              Open in new tab
              <ArrowIcon />
            </a>
            <button
              ref={closeButton}
              type="button"
              class="full-page-action full-page-close"
              onClick={() => props.onClose()}
            >
              <CollapseIcon />
              Exit full page
            </button>
          </div>
        </div>
      </Show>
      <div class="full-page-body">{props.children}</div>
    </div>
  )
}
