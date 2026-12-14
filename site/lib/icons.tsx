import { Show } from "solid-js"
import type { Framework } from "./catalog.ts"
import type { AgentMark } from "./agent-run"

export function ReactIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
      <ellipse cx="8" cy="8" rx="7" ry="2.75" />
      <ellipse cx="8" cy="8" rx="7" ry="2.75" transform="rotate(60 8 8)" />
      <ellipse cx="8" cy="8" rx="7" ry="2.75" transform="rotate(120 8 8)" />
      <circle cx="8" cy="8" r="1.25" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function SolidIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M3 4.8 4.8 1.9C6.6-.5 11.4.8 15.7 3.7l-1.8 3C10 4.1 5.6 2.7 3 4.8Z" />
      <path opacity=".65" d="M3.9 8C1.8 6.4 2.6 4.1 5.3 4c2.8-.2 6 1.4 8.4 3l-1.7.6a5 5 0 0 0-4-.7Z" />
      <path d="m.4 12 1.9-3.1 6-1.9c3.2-.9 6.1 1.7 4.9 4l-1.6 2.7c.3-2.6-2.4-4.4-5.2-3.5Z" />
      <path opacity=".65" d="m.4 12.5 6.2-2c3.3-.9 5.9 2.6 3.2 4.2-2.5 1.4-6.2.1-9.4-2.2Z" />
    </svg>
  )
}

export function FrameworkIcon(props: { framework: Framework }) {
  return (
    <Show when={props.framework === "react"} fallback={<SolidIcon />}>
      <ReactIcon />
    </Show>
  )
}

export function UiSdkIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linejoin="round"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <path d="m8 1.5 6.5 3.25L8 8 1.5 4.75Z M1.5 8 8 11.25 14.5 8 M1.5 11.25 8 14.5l6.5-3.25" />
    </svg>
  )
}

export function ViteIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M.5 3 5.6 4l-.8 5 2.5-.6-.9 4.6Zm9.8 4.8 2.4-4.2 2.8-.6-7.3 12.2Z" />
      <path d="m7 1.7 5-.9-2.2 4.5 2.1-.5-4.8 7.8 1.2-5.7-2.3.6Z" />
    </svg>
  )
}

export function ArrowIcon() {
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
      <path d="M5 11 11 5M6 5h5v5" />
    </svg>
  )
}

export function MarkIcon(props: { mark: AgentMark }) {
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
      <Show when={props.mark === "ok"} fallback={<path d="M8 4.5v4M8 11h.01" />}>
        <path d="m4 8.5 2.5 2.5 5.5-6" />
      </Show>
    </svg>
  )
}

export function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5 3.5v9l7.5-4.5z" fill="currentColor" />
    </svg>
  )
}

export function StopIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <rect x="4" y="4" width="8" height="8" rx="1.5" fill="currentColor" />
    </svg>
  )
}

export function SearchIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <circle cx="8.5" cy="8.5" r="5" />
      <path d="m12.5 12.5 4 4" />
    </svg>
  )
}

export function CursorIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 2.5 13 7.5l-4.5 1-2.25 4.75Z" />
    </svg>
  )
}

export function ResetIcon() {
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
      <path d="M3 8a5 5 0 1 0 1.6-3.7M3 3v2.5h2.5" />
    </svg>
  )
}

export function FilterIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <path d="M2.5 4h11M4.5 8h7M6.5 12h3" />
    </svg>
  )
}

export function ClearIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <path d="m4.5 4.5 7 7m0-7-7 7" />
    </svg>
  )
}

export function ArrowRightIcon() {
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
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  )
}

export function ArrowLeftIcon() {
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
      <path d="M13 8H3m4-4L3 8l4 4" />
    </svg>
  )
}

const toolPaths = {
  book: "M8 4C6 2.5 3.5 2.5 1.5 3v10c2-.5 4.5-.5 6.5 1 2-1.5 4.5-1.5 6.5-1V3c-2-.5-4.5-.5-6.5 1Zm0 0v10",
  monitor: "M2.5 2.5h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1ZM8 12v2m-3 0h6",
  phone:
    "M5.5 1.5h5a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 4 13V3a1.5 1.5 0 0 1 1.5-1.5ZM7.5 12h1",
  add: "M8 2.5v11M2.5 8h11",
  upload: "M8 10V2m-3 3 3-3 3 3M2 10v2.5A1.5 1.5 0 0 0 3.5 14h9a1.5 1.5 0 0 0 1.5-1.5V10",
  download: "M8 2v8m-3-3 3 3 3-3M2 10v2.5A1.5 1.5 0 0 0 3.5 14h9a1.5 1.5 0 0 0 1.5-1.5V10",
  check: "m2.5 8 3.5 3.5L13.5 4",
  trash: "M2 4h12M6 4V2h4v2M4 4l.5 9a1 1 0 0 0 1 1h5a1 1 0 0 0 1-1l.5-9M7 7v4m2-4v4",
  undo: "M2 6h7a4.5 4.5 0 0 1 0 9H7M5 3 2 6l3 3",
}

export function ToolIcon(props: { name: keyof typeof toolPaths }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linejoin="round"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <path d={toolPaths[props.name]} />
    </svg>
  )
}

export function CodeIcon() {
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
      <path d="m5.5 4.5-3.5 3.5 3.5 3.5m5-7 3.5 3.5-3.5 3.5" />
    </svg>
  )
}
