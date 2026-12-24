import { comeBack, leave, leaveSounds } from "@/lib/sodium-leave"

export function attachRemovable(list: HTMLElement, undo: HTMLButtonElement) {
  const order = [...list.children] as HTMLElement[]
  const removed: HTMLElement[] = []
  for (const row of order) row.dataset.motion = "leave"
  const remove = async (event: Event) => {
    const row = (event.target as Element).closest("button")?.closest("li")
    if (!row || row.hasAttribute("data-leaving")) return
    leaveSounds.remove()
    await leave(row, () => row.remove())
    removed.push(row)
    undo.hidden = false
    undo.focus()
  }
  const restore = () => {
    const row = removed.pop()
    if (!row) return
    leaveSounds.undo()
    const after = [...list.children].find((el) => order.indexOf(el as HTMLElement) > order.indexOf(row))
    comeBack(row, list, () => list.insertBefore(row, after ?? null))
    undo.hidden = !removed.length
    row.querySelector("button")?.focus()
  }
  list.addEventListener("click", remove)
  undo.addEventListener("click", restore)
  return () => {
    list.removeEventListener("click", remove)
    undo.removeEventListener("click", restore)
  }
}
