"use client"
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react"
import { mosaicGrid, mosaicStatus, type MosaicRevealOptions, type MosaicRevealStatus } from "@/lib/sodium-mosaic-reveal"
import "./mosaic-reveal.css"

export type MosaicRevealProps = MosaicRevealOptions & {
  style?: CSSProperties & { [key: `--${string}`]: string | number | undefined }
}

function MosaicFrame(props: MosaicRevealProps) {
  const [actual, setActual] = useState<MosaicRevealStatus>("loading")
  const state = mosaicStatus(props.status, Boolean(props.src), actual)
  const grid = mosaicGrid(props.columns, props.rows)
  const image = useRef<HTMLImageElement>(null)
  const resolved = useRef(false)

  const finish = useCallback(
    (element: HTMLImageElement, status: "ready" | "error") => {
      if (resolved.current || !element.isConnected) return
      resolved.current = true
      setActual(status)
      if (status === "ready") props.onLoad?.()
      else props.onError?.()
    },
    [props.onLoad, props.onError],
  )

  // A cached or server-rendered image may complete before event listeners attach.
  useEffect(() => {
    if (image.current?.complete) finish(image.current, image.current.naturalWidth ? "ready" : "error")
  }, [finish])

  return (
    <div data-slot="mosaic-reveal" data-state={state} style={props.style}>
      <div data-slot="mosaic-reveal-stage" aria-busy={state === "loading"}>
        {props.src && (
          <img
            ref={image}
            data-slot="mosaic-reveal-image"
            src={props.src}
            alt={props.alt}
            aria-hidden={state !== "ready" ? true : undefined}
            onLoad={(event) => finish(event.currentTarget, "ready")}
            onError={(event) => finish(event.currentTarget, "error")}
          />
        )}
        <div
          data-slot="mosaic-reveal-grid"
          aria-hidden="true"
          style={{ "--_columns": grid.columns, "--_rows": grid.rows } as CSSProperties}
        >
          {grid.tiles.map((tile) => (
            <span
              key={tile.index}
              data-slot="mosaic-reveal-tile"
              style={{ "--_tone": tile.tone, "--_rank": tile.rank } as CSSProperties}
            />
          ))}
        </div>
        {state === "error" && (
          <div data-slot="mosaic-reveal-error" aria-hidden="true">
            Image unavailable
          </div>
        )}
      </div>
      <span data-slot="mosaic-reveal-status" role="status">
        {state === "ready" ? "Image ready" : state === "error" ? "Image unavailable" : "Loading image"}
      </span>
    </div>
  )
}

/** Reveal an actual image behind a static mosaic when both the source and application are ready. */
export function MosaicReveal(props: MosaicRevealProps) {
  // Key only by source, not status. Replay/hold never refetches the existing image.
  return <MosaicFrame key={props.src ? `source:${props.src}` : "empty"} {...props} />
}
