/**
 * Framework-free helpers and types for PlaceExplorer.
 * Filtering, category derivation, saved selection toggling, and schematic coordinates.
 */

export type PlaceItem = {
  id: string
  name: string
  category: string
  neighborhood: string
  /** Horizontal pin coordinate on the schematic map (`0` to `100`). */
  x: number
  /** Vertical pin coordinate on the schematic map (`0` to `100`). */
  y: number
  /** Concise location summary shown in the detail panel. */
  description: string
  /** Optional walking distance or travel distance label (e.g. `"320 m"`). */
  distance?: string
  /** Optional open hours label (e.g. `"07:00 – 17:00"`). */
  hours?: string
  /** Optional score or rating text (e.g. `"4.8"`). */
  rating?: string
  /** Optional coordinate readout (e.g. `"44.12° N, 124.09° W"`). */
  coordinates?: string
  /** Optional searchable keywords. */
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
  /** Heading displayed above the explorer. Defaults to `"Place explorer"`. */
  title?: string
  /** Optional map region label (e.g. `"Maren Harbor"`). */
  region?: string
  /** Accessible name for the explorer region. Defaults to `title`. */
  label?: string
  /** Collection of places plotted on the map and synchronized list. */
  places: readonly PlaceItem[]
  /** Optional explicit category filter order; defaults to unique categories in `places`. */
  categories?: readonly string[]
  /** Controlled active place id. */
  activeId?: string | null
  /** Initial active place id when uncontrolled. */
  defaultActiveId?: string | null
  onActiveChange?: (id: string | null) => void
  /** Controlled saved place ids. */
  savedIds?: readonly string[]
  /** Initial saved place ids when uncontrolled. */
  defaultSavedIds?: readonly string[]
  onSavedChange?: (ids: string[]) => void
  /** Controlled active category (`"all"` or a category name). */
  category?: string
  /** Initial category filter when uncontrolled. Defaults to `"all"`. */
  defaultCategory?: string
  onCategoryChange?: (category: string) => void
  /** Controlled search query. */
  query?: string
  /** Initial search query when uncontrolled. */
  defaultQuery?: string
  onQueryChange?: (query: string) => void
  /** Controlled toggle showing only saved places. */
  savedOnly?: boolean
  /** Initial saved-only filter state when uncontrolled. */
  defaultSavedOnly?: boolean
  onSavedOnlyChange?: (savedOnly: boolean) => void
  /** Optional label for the detail panel's primary action button. */
  actionLabel?: string
  /** Optional callback triggered by the detail panel action; supports Promise pending state. */
  onPlaceAction?: (place: PlaceItem) => unknown
}

export function derivePlaceCategories(
  places: readonly PlaceItem[],
  explicit?: readonly string[],
): string[] {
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
    const haystack = [
      place.name,
      place.neighborhood,
      place.category,
      place.description,
      ...(place.tags ?? []),
    ]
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
  return savedIds.includes(id)
    ? savedIds.filter((entry) => entry !== id)
    : [...savedIds, id]
}

export function clampMapPercent(value: number): number {
  if (!Number.isFinite(value)) return 50
  return Math.max(6, Math.min(94, Number(value.toFixed(2))))
}

export function formatPinNumber(index: number): string {
  return String(index + 1).padStart(2, "0")
}

/** Schematic polyline connecting saved visible places on the `600 x 380` SVG base map. */
export function savedTrailPath(
  visiblePlaces: readonly PlaceItem[],
  savedIds: readonly string[],
): string {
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
