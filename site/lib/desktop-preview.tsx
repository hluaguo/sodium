import { createSignal, createUniqueId, onSettled, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import type { RegistryItem } from "./catalog"
import "./desktop-preview.css"

export function DesktopPreview(props: Pick<RegistryItem, "viewport"> & { children: JSX.Element }) {
  return (
    <Show when={props.viewport === "desktop"} fallback={props.children}>
      <DesktopStage>{props.children}</DesktopStage>
    </Show>
  )
}

function DesktopStage(props: { children: JSX.Element }) {
  const id = createUniqueId()
  let stage!: HTMLDivElement
  const [narrow, setNarrow] = createSignal(false)
  const [inspect, setInspect] = createSignal(false)
  const [mounted, setMounted] = createSignal(false)
  onSettled(() => {
    let frame = 0
    const measure = (width: number) => {
      const small = width < 1024
      setNarrow(small)
      if (!small) setMounted(true)
    }
    const observer = new ResizeObserver(([entry]) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => measure(entry.contentRect.width))
    })
    observer.observe(stage)
    measure(stage.clientWidth)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  })

  return (
    <div class="desktop-stage" ref={stage}>
      <Show when={narrow()}>
        <div class="desktop-notice" data-agent-hidden data-open={inspect() ? "" : undefined}>
          <svg
            height="24"
            width="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            aria-hidden="true"
          >
            <rect x="2" y="3" width="20" height="14" rx="2" />
            <path d="M12 17v4m-5 0h10" />
          </svg>
          <span>Designed for desktop (1024px+)</span>
          <button
            type="button"
            aria-controls={id}
            aria-expanded={inspect() ? "true" : "false"}
            onClick={() => {
              setMounted(true)
              setInspect((open) => !open)
            }}
          >
            {inspect() ? "Hide preview" : "Preview anyway"}
          </button>
        </div>
      </Show>
      <div
        id={id}
        class="desktop-scroll"
        hidden={narrow() && !inspect()}
        role="region"
        aria-label={narrow() ? "Desktop preview, scroll horizontally to explore" : "Desktop preview"}
        tabindex={narrow() ? 0 : undefined}
      >
        <Show when={mounted()}>
          <div class="desktop-canvas">{props.children}</div>
        </Show>
      </div>
    </div>
  )
}
