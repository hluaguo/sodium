export type PlaceItem = {
  id: string
  name: string
  category: string
  neighborhood: string
  x: number
  y: number
  description: string
  distance?: string
  hours?: string
  rating?: string
  coordinates?: string
  tags?: readonly string[]
}

export type PlaceExplorerMapContext = {
  places: readonly PlaceItem[]
  visiblePlaces: readonly PlaceItem[]
  activePlace: PlaceItem | undefined
  hoveredId: string | null
  savedIds: readonly string[]
  selectPlace: (id: string) => void
  hoverPlace: (id: string | null) => void
  toggleSave: (id: string) => void
}

export type PlaceExplorerBaseProps = {
  title?: string
  region?: string
  label?: string
  places: readonly PlaceItem[]
  categories?: readonly string[]
  activeId?: string | null
  defaultActiveId?: string | null
  onActiveChange?: (id: string | null) => void
  savedIds?: readonly string[]
  defaultSavedIds?: readonly string[]
  onSavedChange?: (ids: string[]) => void
  category?: string
  defaultCategory?: string
  onCategoryChange?: (category: string) => void
  query?: string
  defaultQuery?: string
  onQueryChange?: (query: string) => void
  savedOnly?: boolean
  defaultSavedOnly?: boolean
  onSavedOnlyChange?: (savedOnly: boolean) => void
  actionLabel?: string
  onPlaceAction?: (place: PlaceItem) => unknown
}

export function derivePlaceCategories(places: readonly PlaceItem[], explicit?: readonly string[]): string[] {
  if (explicit?.length) return Array.from(new Set(explicit))
  const seen = new Set<string>()
  const result: string[] = []
  for (const place of places) {
    if (!seen.has(place.category)) {
      seen.add(place.category)
      result.push(place.category)
    }
  }
  return result
}

export function filterPlaces(
  places: readonly PlaceItem[],
  options: {
    query: string
    category: string
    savedOnly: boolean
    savedIds: readonly string[]
  },
): PlaceItem[] {
  const needle = options.query.trim().toLowerCase()
  const savedSet = options.savedOnly ? new Set(options.savedIds) : null
  return places.filter((place) => {
    if (options.category !== "all" && place.category !== options.category) return false
    if (savedSet && !savedSet.has(place.id)) return false
    if (!needle) return true
    const haystack = [place.name, place.neighborhood, place.category, place.description, ...(place.tags ?? [])]
      .join(" ")
      .toLowerCase()
    return haystack.includes(needle)
  })
}

export function resolveActivePlace(
  visiblePlaces: readonly PlaceItem[],
  activeId?: string | null,
): PlaceItem | undefined {
  if (!visiblePlaces.length) return undefined
  return (activeId ? visiblePlaces.find((place) => place.id === activeId) : undefined) ?? visiblePlaces[0]
}

export function toggleSavedPlaceId(savedIds: readonly string[], id: string): string[] {
  return savedIds.includes(id) ? savedIds.filter((entry) => entry !== id) : [...savedIds, id]
}

export function clampMapPercent(value: number): number {
  if (!Number.isFinite(value)) return 50
  return Math.max(6, Math.min(94, Number(value.toFixed(2))))
}

export function formatPinNumber(index: number): string {
  return String(index + 1).padStart(2, "0")
}

export function savedTrailPath(visiblePlaces: readonly PlaceItem[], savedIds: readonly string[]): string {
  const saved = visiblePlaces.filter((place) => savedIds.includes(place.id))
  if (saved.length < 2) return ""
  return saved
    .map((place, index) => {
      const px = Number(((clampMapPercent(place.x) / 100) * 600).toFixed(1))
      const py = Number(((clampMapPercent(place.y) / 100) * 380).toFixed(1))
      return `${index === 0 ? "M" : "L"} ${px} ${py}`
    })
    .join(" ")
}
