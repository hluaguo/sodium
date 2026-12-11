export type SpatialGalleryMeta = {
  label: string
  value: string
}

export type SpatialGalleryItemBase = {
  id: string
  title: string
  category?: string
  description?: string
  image?: string
  alt?: string
  meta?: SpatialGalleryMeta[]
}

export type SpatialGalleryProjection = "depth" | "flat"
export type SpatialGallerySelectionMode = "none" | "single" | "multiple"

export function clampGalleryIndex(index: number, count: number): number {
  if (count <= 0) return 0
  return Math.min(Math.max(Math.trunc(index), 0), count - 1)
}

export function resolveGalleryIndex(items: readonly SpatialGalleryItemBase[], id: string | undefined): number {
  if (!items.length || !id) return 0
  const index = items.findIndex((item) => item.id === id)
  return index >= 0 ? index : 0
}

export function formatGalleryCounter(index: number, total: number): string {
  if (total <= 0) return "00 / 00"
  const width = Math.max(2, String(total).length)
  const current = String(clampGalleryIndex(index, total) + 1).padStart(width, "0")
  return `${current} / ${String(total).padStart(width, "0")}`
}

export function toggleGallerySelection(
  current: readonly string[],
  id: string,
  mode: SpatialGallerySelectionMode,
): string[] {
  if (mode === "none") return [...current]
  const exists = current.includes(id)
  if (mode === "single") return exists ? [] : [id]
  return exists ? current.filter((item) => item !== id) : [...current, id]
}
