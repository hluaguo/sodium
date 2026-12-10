type HoverEvent = {
  currentTarget: EventTarget | null
  target: EventTarget | null
  pointerType: string
}

/**
 * Spread on a collection and mark each item with data-sd-hover-item.
 * Reports the hovered element, retains it across gutters, and reports null
 * when the pointer exits or is cancelled. Focus and selection belong to the caller.
 */
export function hoverCollection(onChange: (item: HTMLElement | null) => void) {
  const owner = "[data-sd-hover-collection]"
  const itemFrom = (target: EventTarget | null, root: EventTarget | null) => {
    if (!(target instanceof Element) || target.closest(owner) !== root) return null
    const item = target.closest<HTMLElement>("[data-sd-hover-item]")
    return item?.closest(owner) === root ? item : null
  }
  return {
    "data-sd-hover-collection": "",
    onPointerOver: (event: HoverEvent & { relatedTarget: EventTarget | null }) => {
      if (event.pointerType === "touch") return
      const item = itemFrom(event.target, event.currentTarget)
      if (item && item !== itemFrom(event.relatedTarget, event.currentTarget)) onChange(item)
    },
    onPointerLeave: (event: HoverEvent) => {
      if (event.pointerType !== "touch") onChange(null)
    },
    onPointerCancel: (event: HoverEvent) => {
      if (
        event.pointerType !== "touch" &&
        event.target instanceof Element &&
        event.target.closest(owner) === event.currentTarget
      )
        onChange(null)
    },
  }
}
