export type BreadcrumbSegment = { value: string; label: string }

/** Always preserve the first segment and the tail, with one overflow entry. */
export function breadcrumbRange(segments: BreadcrumbSegment[], maxVisible = 3) {
  const limit = Math.max(2, Math.floor(maxVisible))
  if (segments.length <= limit) return { first: [], hidden: [], tail: segments }
  return {
    first: segments.slice(0, 1),
    hidden: segments.slice(1, 1 + segments.length - limit),
    tail: segments.slice(1 + segments.length - limit),
  }
}
