import type { CSSProperties } from "react"
import { MediaLink } from "@/components/ui/media-link"

const folds = Array.from({ length: 24 }, (_, i) => {
  const x = 142 + i * 8
  const tilt = -28 + i * 2.5
  return `<ellipse cx="${x}" cy="160" rx="66" ry="107" transform="rotate(${tilt} ${x} 160)"/>`
})
const print = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320"><rect width="480" height="320" fill="#1c1c1c"/><g stroke="#f1f1f1" fill="none" stroke-width="1.5">${folds.join("")}</g></svg>`
const cover = {
  kind: "image",
  src: "data:image/svg+xml," + encodeURIComponent(print),
  alt: "A tunnel of silver ellipses",
} as const

export function Example(props: { title?: string; meta?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%, 20rem)", "--sd-media-ratio": "3 / 2" } as CSSProperties}>
      <MediaLink
        href="https://sodium-ui.dev/blocks/work-grid"
        title={props.title ?? "Work grid"}
        media={cover}
        meta={props.meta === false ? undefined : "Portfolio"}
      />
    </div>
  )
}
