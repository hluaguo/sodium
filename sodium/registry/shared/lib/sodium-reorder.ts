export function moveAt<T>(items: T[], from: number, to: number): T[]
export function moveAt<T>(items: readonly T[], from: number, to: number): readonly T[]
export function moveAt<T>(items: readonly T[], from: number, to: number): readonly T[] {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from >= items.length) return items
  const target = Math.min(items.length - 1, Math.max(0, to))
  if (from === target) return items
  const next = items.slice()
  const [entry] = next.splice(from, 1)
  next.splice(target, 0, entry)
  return next
}
