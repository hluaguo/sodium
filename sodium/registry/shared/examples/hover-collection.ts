import { hoverCollection } from "@/lib/sodium-hover-collection"

export function attachHover(list: HTMLElement, label: HTMLElement) {
  const hover = hoverCollection((item) => {
    label.textContent = item?.textContent ?? ""
  })
  list.dataset.sdHoverCollection = ""
  for (const item of list.querySelectorAll<HTMLElement>("li")) item.dataset.sdHoverItem = ""
  const controller = new AbortController()
  const { signal } = controller
  list.addEventListener("pointerover", hover.onPointerOver, { signal })
  list.addEventListener("pointerleave", hover.onPointerLeave, { signal })
  list.addEventListener("pointercancel", hover.onPointerCancel, { signal })
  return () => controller.abort()
}
