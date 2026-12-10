export type Step = {
  id: string
  name: string
  kind: "input" | "retrieve" | "transform" | "review" | "output"
  instruction: string
}

export function moveStep(items: Step[], id: string, direction: -1 | 1) {
  const index = items.findIndex((item) => item.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= items.length) return items
  const next = [...items]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}
