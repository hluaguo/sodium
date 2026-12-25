type RowDrag = {
  list: HTMLElement
  selector: string
  onDrop: (from: number, to: number, settle: () => void) => void
}

export function startRowDrag(event: PointerEvent, { list, selector, onDrop }: RowDrag) {
  const grip = event.currentTarget as HTMLElement
  const row = grip.closest<HTMLElement>(selector)
  if (event.button !== 0 || !row || list.hasAttribute("data-dragging")) return
  event.preventDefault()
  const rows = [...list.querySelectorAll<HTMLElement>(selector)]
  const boxes = rows.map((el) => ({ top: el.offsetTop, height: el.offsetHeight }))
  const from = rows.indexOf(row)
  const own = boxes[from]
  const last = boxes[boxes.length - 1]
  const step = own.height + (Number.parseFloat(getComputedStyle(list).rowGap) || 0)
  const origin = event.clientY - list.getBoundingClientRect().top
  let to = from

  const move = (next: PointerEvent) => {
    const travel = next.clientY - list.getBoundingClientRect().top - origin
    const offset = Math.min(last.top + last.height - own.height - own.top, Math.max(boxes[0].top - own.top, travel))
    const top = own.top + offset
    to = from
    row.style.translate = `0 ${offset}px`
    for (const [index, el] of rows.entries()) {
      if (index === from) continue
      const middle = boxes[index].top + boxes[index].height / 2
      const passed = index > from ? top + own.height > middle : top < middle
      if (passed) to = index > from ? Math.max(to, index) : Math.min(to, index)
      el.style.translate = passed ? `0 ${index > from ? -step : step}px` : ""
    }
  }
  const settle = () => {
    list.removeAttribute("data-dragging")
    row.removeAttribute("data-dragging")
    for (const el of rows) el.style.translate = ""
  }
  const stop = new AbortController()
  const finish = (target: number) => {
    stop.abort()
    onDrop(from, target, settle)
  }
  const { signal } = stop
  grip.setPointerCapture(event.pointerId)
  list.setAttribute("data-dragging", "")
  row.setAttribute("data-dragging", "")
  grip.addEventListener("pointermove", move, { signal })
  grip.addEventListener("pointerup", () => finish(to), { signal })
  grip.addEventListener("pointercancel", () => finish(from), { signal })
  grip.ownerDocument.addEventListener("keydown", (key) => key.key === "Escape" && finish(from), { signal })
}

export function reorderSummary(items: readonly { checked?: boolean }[]) {
  return `${items.filter((item) => item.checked).length} of ${items.length} done`
}
