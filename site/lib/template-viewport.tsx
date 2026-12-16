import { onSettled } from "solid-js"
import type { JSX } from "@solidjs/web"
import "./template-viewport.css"

export const TEMPLATE_VIEWPORT_WIDTH = 1920
export const TEMPLATE_VIEWPORT_HEIGHT = 1080

export function TemplateViewport(props: { expanded?: boolean; children: JSX.Element }) {
  let frame!: HTMLDivElement
  onSettled(() => {
    let raf = 0
    const measure = (width: number) => {
      if (width > 0) frame.style.setProperty("--template-scale", String(width / TEMPLATE_VIEWPORT_WIDTH))
    }
    const observer = new ResizeObserver(([entry]) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => measure(entry.contentRect.width))
    })
    observer.observe(frame)
    measure(frame.clientWidth)
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  })

  return (
    <div class="template-viewport" ref={frame} data-expanded={props.expanded ? "" : undefined}>
      <div class="template-viewport-canvas">{props.children}</div>
    </div>
  )
}
