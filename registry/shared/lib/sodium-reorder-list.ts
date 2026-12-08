export type ReorderItem = { id: string; label: string; checked?: boolean }

export function moveItem(items: ReorderItem[], id: string, direction: -1 | 1): ReorderItem[] {
  const index = items.findIndex((item) => item.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= items.length) return items
  const next = items.slice()
  next.splice(target, 0, ...next.splice(index, 1))
  return next
}
