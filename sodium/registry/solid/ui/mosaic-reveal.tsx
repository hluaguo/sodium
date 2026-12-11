import { createMemo, createSignal, For, onSettled, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { mosaicGrid, mosaicStatus, type MosaicRevealOptions, type MosaicRevealStatus } from "@/lib/sodium-mosaic-reveal"
import "./mosaic-reveal.css"

export type MosaicRevealProps = MosaicRevealOptions & { style?: JSX.CSSProperties }

function MosaicFrame(props: MosaicRevealProps) {
  const [actual, setActual] = createSignal<MosaicRevealStatus>("loading")
  const state = () => mosaicStatus(props.status, Boolean(props.src), actual())
  const grid = createMemo(() => mosaicGrid(props.columns, props.rows))
  let image: HTMLImageElement | undefined
  let resolved = false

  const finish = (element: HTMLImageElement, status: "ready" | "error") => {
    if (resolved || !element.isConnected) return
    resolved = true
    setActual(status)
    if (status === "ready") props.onLoad?.()
    else props.onError?.()
  }

  // A cached or server-rendered image may complete before event listeners attach.
  onSettled(() => {
    if (image?.complete) finish(image, image.naturalWidth ? "ready" : "error")
  })

  return (
    <div data-slot="mosaic-reveal" data-state={state()} style={props.style}>
      <div data-slot="mosaic-reveal-stage" aria-busy={state() === "loading" ? "true" : "false"}>
        <Show when={props.src}>
          <img
            ref={(element) => (image = element)}
            data-slot="mosaic-reveal-image"
            src={props.src}
            alt={props.alt}
            aria-hidden={state() !== "ready" ? "true" : undefined}
            onLoad={(event) => finish(event.currentTarget, "ready")}
            onError={(event) => finish(event.currentTarget, "error")}
          />
        </Show>
        <div
          data-slot="mosaic-reveal-grid"
          aria-hidden="true"
          style={{ "--_columns": grid().columns, "--_rows": grid().rows }}
        >
          <For each={grid().tiles}>
            {(tile) => <span data-slot="mosaic-reveal-tile" style={{ "--_tone": tile.tone, "--_rank": tile.rank }} />}
          </For>
        </div>
        <Show when={state() === "error"}>
          <div data-slot="mosaic-reveal-error" aria-hidden="true">
            Image unavailable
          </div>
        </Show>
      </div>
      <span data-slot="mosaic-reveal-status" role="status">
        {state() === "ready" ? "Image ready" : state() === "error" ? "Image unavailable" : "Loading image"}
      </span>
    </div>
  )
}

/** Reveal an actual image behind a static mosaic when both the source and application are ready. */
export function MosaicReveal(props: MosaicRevealProps) {
  // Key only by source, not status. Replay/hold never refetches the existing image.
  return (
    <Show when={props.src} keyed fallback={<MosaicFrame {...props} src={undefined} />}>
      {(src) => <MosaicFrame {...props} src={src} />}
    </Show>
  )
}
