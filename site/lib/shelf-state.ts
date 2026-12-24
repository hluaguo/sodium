import index from "virtual:sodium-library"
import { createEffect, createMemo, createSignal, onSettled, untrack } from "solid-js"
import { sets, setLabel } from "../../frames/kit/shared/sets.ts"
import { arrival, path, replacePath } from "../router"
import { usePageCommands } from "./commands"
import { BLOCK_GROUPS, COMPONENT_FAMILIES, familyOf, PRIMITIVE_GROUPS, renamedGroup, TEMPLATES } from "./discovery"
import { useFilterInput, viewCommand } from "./filter-input"
import type { LibraryItem } from "./library-index"
import { matchesAsk } from "./movements"
import {
  frameType,
  groupBy,
  isShelf,
  JOBS,
  noun,
  placeOf,
  readPlace,
  shelfHref,
  within,
  type Kind,
  type Place,
  type Size,
} from "./shelf"

type View = "live" | "index"
type State = Place & { topic: string; query: string; view: View }
type Section = { title?: string; items: LibraryItem[] }

const STEP = 48
const highlights = [
  "block:agent-composer",
  "frame:verb-director",
  "component:split-flap",
  "primitive:hold",
  "frame:sea-chart",
  "block:execution-inspector",
  "frame:kiln-turn",
  "component:orbit",
  "frame:swiss-numeral",
  "block:diff-review",
  "frame:question-field",
  "template:portfolio",
  "frame:playbill",
  "primitive:slide-control",
  "frame:receipt",
  "component:easing-editor",
  "frame:curve-editor",
]

function mix(items: LibraryItem[]) {
  const byId = new Map(items.map((item) => [item.id, item]))
  const first = highlights.flatMap((id) => byId.get(id) ?? [])
  const rest = groupBy(
    items.filter((item) => !highlights.includes(item.id)),
    (item) => item.group,
  ).flatMap(({ items }) => items.map((item, i) => ({ item, position: (i + 0.5) / items.length })))
  return [...first, ...rest.sort((a, b) => a.position - b.position).map(({ item }) => item)]
}

const mixed = mix(index.items)
const places = new Map(index.items.map((item) => [item.id, placeOf(item)]))
const byId = new Map(index.items.map((item) => [item.id, item]))
const text = new Map(
  index.items.map((item) => [
    item.id,
    [item.title, item.type, item.group, item.description, ...item.keywords].join(" "),
  ]),
)
const pick = (place: Place) =>
  (place.kind === "all" || (place.kind === "interface" && place.size === "any") ? mixed : index.items).filter((item) =>
    within(place, places.get(item.id)!),
  )
const inTopic = (place: Place, topic: string) =>
  JOBS[topic]?.flatMap((id) => byId.get(id) ?? []).filter((item) => within(place, places.get(item.id)!)) ??
  pick(place).filter((item) => item.topics.includes(topic))

const families: Record<Size, string[]> = {
  any: Object.keys(JOBS),
  part: PRIMITIVE_GROUPS.map(({ title }) => title),
  piece: COMPONENT_FAMILIES,
  section: BLOCK_GROUPS,
  whole: Array.from(new Set(TEMPLATES.map(familyOf))),
}
function topicsOf(place: Place) {
  if (place.kind === "all") return place.size === "any" ? families.any : []
  if (place.kind === "motion") return []
  if (place.kind === "interface") return families[place.size]
  const topics =
    place.size === "part" || place.size === "piece"
      ? ["Primitives", "BGM", "Transitions", "Sculptures"].map((layer) => frameType(layer) + "s")
      : sets.map(setLabel)
  return topics.filter((topic) => inTopic(place, topic).length)
}

const slug = (name: string) => name.toLowerCase().replaceAll(" ", "-")
function readTopic(place: Place, params: URLSearchParams) {
  const topics = topicsOf(place)
  const layer = params.get("layer")
  const asked = params.get("group") ?? params.get("set") ?? (layer && frameType(layer) + "s")
  if (!asked) return params.get("media") === "region" ? setLabel("screen moves") : ""
  const names = [slug(asked), slug(renamedGroup(asked, place.size === "piece") ?? asked)]
  return topics.find((topic) => names.includes(slug(topic))) ?? ""
}
function read(): State {
  const params = new URLSearchParams(location.search)
  const place = readPlace(location.pathname, params)
  return {
    ...place,
    topic: readTopic(place, params),
    query: params.get("q") ?? (params.get("media") === "object" ? "GLB" : ""),
    view: params.get("view") === "index" ? "index" : "live",
  }
}
function hrefOf(state: State) {
  const url = new URL(shelfHref(state), location.origin)
  if (state.topic) url.searchParams.set("group", state.topic)
  if (state.query.trim()) url.searchParams.set("q", state.query.trim())
  if (state.view === "index") url.searchParams.set("view", "index")
  return url.pathname + url.search
}

const visits = new Map<string, { limit: number; top: number }>()

export function useShelf(flip: (mutate: () => boolean) => boolean) {
  const start = read()
  const visit = arrival.back ? visits.get(hrefOf(start)) : undefined
  arrival.back = false
  const [state, setState] = createSignal(start)
  const [limit, setLimit] = createSignal(visit?.limit ?? STEP)
  const place = createMemo<Place>(() => ({ kind: state().kind, size: state().size }))

  const go = (next: State) =>
    flip(() => {
      const before = state()
      if (hrefOf(before) === hrefOf(next) && before.query === next.query) return false
      if (before.view === next.view) setLimit(STEP)
      setState(next)
      return true
    })
  const change = (patch: Partial<State>) => {
    const next = { ...state(), ...patch }
    if (next.kind === "motion") next.size = "any"
    if (("kind" in patch || "size" in patch) && !topicsOf(next).includes(next.topic)) next.topic = ""
    go(next)
    if (hrefOf(next) !== location.pathname + location.search) replacePath(hrefOf(next))
  }
  const sync = () => {
    if (!isShelf(location.pathname)) return
    const next = read()
    if (hrefOf(next) === hrefOf(state())) return
    go(next)
  }
  const href = () => hrefOf(state())
  createEffect(path, () => untrack(sync))
  createEffect(
    () => [href(), limit()] as const,
    ([place, limit]) => {
      visits.set(place, { limit, top: scrollY })
    },
  )
  onSettled(() => {
    if (href() !== location.pathname + location.search) replacePath(href())
    if (visit) window.scrollTo({ top: visit.top, behavior: "instant" })
    const events = new AbortController()
    const { signal } = events
    window.addEventListener("collectionnavigation", sync, { signal })
    window.addEventListener("popstate", sync, { signal })
    window.addEventListener(
      "scroll",
      () => {
        if (isShelf(location.pathname)) visits.set(hrefOf(state()), { limit: limit(), top: scrollY })
      },
      { signal, passive: true },
    )
    return () => events.abort()
  })

  const found = createMemo(() => {
    const items = state().topic ? inTopic(place(), state().topic) : pick(place())
    return items.filter((item) => matchesAsk(text.get(item.id)!, state().query))
  })
  const shown = createMemo(() => found().slice(0, limit()))
  const sections = createMemo<Section[]>(() => {
    const { kind, size, topic, query } = state()
    if (kind !== "interface" || size === "any" || size === "whole" || topic || query.trim()) return [{ items: shown() }]
    return groupBy(shown(), (item) => item.topics[0]!)
  })
  usePageCommands(() => [viewCommand(state().view, (view) => change({ view }))])

  return {
    state,
    place,
    topics: createMemo(() => topicsOf(place())),
    found,
    sections,
    hidden: () => found().length - shown().length,
    more: () => setLimit((value) => value + STEP),
    total: createMemo(() => pick(place()).length),
    elsewhere: createMemo(() => mixed.filter((item) => matchesAsk(text.get(item.id)!, state().query)).length),
    narrowed: () => !!state().topic || !!state().query.trim(),
    href,
    change,
    setKind: (kind: Kind) => change({ kind }),
    setSize: (size: Size) => change({ size }),
    search: useFilterInput({
      get noun() {
        return noun(place())
      },
      query: () => state().query,
      setQuery: (query) => change({ query }),
    }),
  }
}
