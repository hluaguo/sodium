import { onSettled } from "solid-js"
import type { JSX } from "@solidjs/web"
import "./template-viewport.css"

const WIDE = 1920
const PHONE = 390

export function TemplateViewport(props: { expanded?: boolean; children: JSX.Element }) {
  let frame!: HTMLDivElement
  onSettled(() => {
    let raf = 0
    const measure = (width: number) => {
      if (width <= 0) return
      const phone = width < 640
      frame.toggleAttribute("data-phone", phone)
      frame.style.setProperty("--template-scale", String(width / (phone ? PHONE : WIDE)))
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
