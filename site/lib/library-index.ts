import { frameFor } from "./library-pairs.ts"
import { setLabel, sets } from "../../frames/kit/shared/sets.ts"
import { CATALOG_COMPONENTS, MOTIONS, PRIMITIVES, orderedBlocks, TEMPLATES, itemHref, familyOf } from "./discovery.ts"
import { frameType } from "./shelf.ts"
import { searchTerms } from "./search-terms.ts"
import type { RegistryItem } from "./catalog.ts"
import type { Entry } from "../../frames/kit/registry.ts"

export type Collection = "Motion" | "Primitives" | "Components" | "Blocks" | "Templates" | "Frames"
export type Piece = Pick<Entry, "id" | "name" | "description" | "layer" | "duration" | "tags" | "media"> & {
  model?: unknown
  backbone?: { marks?: object }
}
export type Campaign = { id: string; name: string; description: string }
export type LibraryItem = {
  id: string
  name: string
  group: Collection
  type: string
  title: string
  description: string
  href: string
  topics: string[]
  keywords: string[]
  note: string
  duration?: number
  pairedWith?: string
}

const asUI = (group: Collection, items: RegistryItem[], type = group.slice(0, -1)) =>
  items.map<LibraryItem>((item) => ({
    id: item.layer + ":" + item.name,
    name: item.name,
    group,
    type,
    note: type,
    title: item.title,
    description: item.description,
    href: itemHref(item),
    topics: [familyOf(item)],
    keywords: [...new Set([group, familyOf(item), ...searchTerms(item)].filter(Boolean))],
  }))

export function libraryIndex(pieces: Piece[], campaigns: Campaign[]) {
  const frames = pieces.map<LibraryItem>((piece) => ({
    id: "frame:" + piece.id,
    name: piece.id,
    group: "Frames",
    type: frameType(piece.layer),
    note: frameType(piece.layer) + (piece.layer === "BGM" ? "" : " · " + Number(piece.duration.toFixed(2)) + "s"),
    title: piece.name,
    description: piece.description,
    href: "/frames/" + piece.id,
    topics: [...sets.filter((set) => piece.tags.includes(set)).map(setLabel), frameType(piece.layer) + "s"],
    keywords: [
      ...new Set([
        "frames",
        "video",
        piece.layer,
        piece.id,
        ...piece.tags,
        ...(piece.media ?? []),
        ...(piece.model ? ["3D", "GLB", "Three.js"] : []),
        ...Object.keys(piece.backbone?.marks ?? {}),
      ]),
    ],
    duration: piece.duration,
  }))
  const interfaces = [
    ...asUI("Motion", MOTIONS, "Motion and sound"),
    ...asUI("Primitives", PRIMITIVES),
    ...asUI("Components", CATALOG_COMPONENTS),
    ...asUI("Blocks", orderedBlocks),
    ...asUI("Templates", TEMPLATES),
  ]
  const byUI = new Map(interfaces.map((item) => [item.name, item]))
  const byFrame = new Map(frames.map((item) => [item.name, item]))
  for (const [name, slug] of frameFor) {
    const ui = byUI.get(name),
      film = byFrame.get(slug)
    if (!ui || !film || film.pairedWith)
      throw new Error("Check the UI and Frame pair in site/lib/library-pairs.ts for " + name + " and " + slug)
    ui.pairedWith = film.id
    film.pairedWith = ui.id
    ui.keywords.push(film.title)
    film.keywords.push(ui.title)
  }
  return {
    items: [...interfaces, ...frames],
    films: campaigns.map(({ id, name, description }) => ({
      title: name,
      detail: description,
      href: "/frames/films?film=" + id,
      kind: "Film",
      keywords: ["frames", "film", "campaign", id],
    })),
  }
}
export type LibraryIndex = ReturnType<typeof libraryIndex>
