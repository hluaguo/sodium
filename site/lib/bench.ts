import { framePages } from "./frame-data.ts"
import { CATALOG_COMPONENTS, familyOf, itemHref, MOTIONS, orderedBlocks, PRIMITIVES, TEMPLATES } from "./discovery"
import type { Collection } from "./library-index"
import { frameType, placeOf, readPlace, shelfHref, within, type Place } from "./shelf"

export type BenchItem = {
  id: string
  name: string
  title: string
  text: string
  href: string
  group: Collection
  topic: string
  place: Place
}

const collections: [Collection, typeof PRIMITIVES][] = [
  ["Motion", MOTIONS],
  ["Primitives", PRIMITIVES],
  ["Components", CATALOG_COMPONENTS],
  ["Blocks", orderedBlocks],
  ["Templates", TEMPLATES],
]
export const benchItems: BenchItem[] = [
  ...collections.flatMap(([group, items]) =>
    items.map((item) => ({
      id: item.layer + ":" + item.name,
      name: item.name,
      title: item.title,
      text: item.title + " " + item.description,
      href: itemHref(item),
      group,
      topic: familyOf(item),
      place: placeOf({ group, type: group }),
    })),
  ),
  ...framePages.map((frame) => ({
    id: "frame:" + frame.id,
    name: frame.id,
    title: frame.name,
    text: frame.name + " " + frame.description,
    href: "/frames/" + frame.id,
    group: "Frames" as const,
    topic: frameType(frame.layer) + "s",
    place: placeOf({ group: "Frames", type: frameType(frame.layer) }),
  })),
]
const byId = new Map(benchItems.map((item) => [item.id, item]))

const KEY = "sodium:trail"
export type Trail = { href: string; ids?: string[] }
export function leaveTrail(trail: Trail) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(trail))
  } catch {}
}
function readTrail(): Trail | undefined {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null") ?? undefined
  } catch {}
}

export function benchFor(id: string) {
  const item = byId.get(id)!
  const trail = readTrail()
  const place = item.place
  if (trail?.ids?.includes(id)) {
    const items = trail.ids.flatMap((entry) => byId.get(entry) ?? [])
    return { item, items, back: trail.href, narrowed: true }
  }
  const items = benchItems.filter((entry) => within(place, entry.place))
  const from = trail && !trail.ids ? new URL(trail.href, location.origin) : undefined
  const back = from && within(readPlace(from.pathname, from.searchParams), place) ? trail!.href : shelfHref(place)
  return { item, items, back, narrowed: false }
}
