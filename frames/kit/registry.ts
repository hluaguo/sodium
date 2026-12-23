import type { Motion } from "./shared/frame.ts"
import { backboneInfo } from "./shared/backbone.ts"
import { layerNames, layers, type Layer } from "./shared/layers.ts"
export { layerNames, type Layer }

export type Entry = Motion & { path: string; backbone?: ReturnType<typeof backboneInfo> }
export const intro: Record<Layer, string> = {
  BGM: "Music frameworks for your own score. Supply a motif, a beat or a set of cuts and let each rule write one part.",
  Primitives: "One reusable operation, with a function you can call on your own artwork.",
  Sculptures: "Dimensional objects with their own material, mechanism and point of view.",
  Motions: "One idea each, from an engraved chart to a search box that answers in place.",
  Transitions: "A physical connection between two shots. Bring your own artwork or start with the originals.",
  Sequences: "Longer pieces with a beginning and an end, from film titles to a game that plays itself.",
}

/** Collections in the gallery. A piece joins one by carrying its name as a tag. */
export const sets = ["old print", "posters", "old screens", "software", "screen moves", "charts", "photographs"]
export const setLabel = (name: string) => name[0].toUpperCase() + name.slice(1)
export const setSlug = (name: string) => name.replaceAll(" ", "-")

export const featured = [
  "home-by-six", "swiss-numeral", "same-curve",
  "sea-chart", "wall-switch", "question-field",
  "painted-credits", "full-stop", "label-to-sleeve",
  "out-of-office", "every-window", "through-button",
  "fillmore", "instant-sole", "playbill",
  "waterline", "last-word", "receipt",
  "film-title",
  "op-fold", "copper-plate", "button-to-player",
  "loudhailer", "tide-curve", "dive-timer",
  "teletext", "photo-essay", "cut-paper",
  "year-sheet", "register-print", "split-flap",
  "one-line", "ocean-liner", "curve-editor",
  "color-field", "woodblock", "home-page",
  "picture-headline", "climbing-cam", "telegram",
  "totem", "hill-walk", "phone-screen",
  "paper-tear", "printed-book", "verb-director",
  "citrus-mill", "train-graph", "photocopy",
  "word-swap", "sun-print", "canary-rollout",
  "line-lettering", "focus-push", "match-label",
  "vector-lander", "letter-overlap", "browser-scroll",
  "kiln-turn", "star-atlas", "one-word",
  "detail-lift", "through-letter", "hull-lines",
  "terminal-build", "swiss-arcs", "slide-projector",
  "brass-telescope", "two-cursors", "one-bit",
  "contact-sheet", "lyric-lines", "concrete-speaker",
  "iris-rings", "picture-rows", "before-after",
  "pixel-quest", "remind-me", "page-turn",
  "bellows-drive", "three-crops", "dot-screen",
  "shell-form", "tile-flip", "slat-turn",
]

export function registry(parts: Record<string, Motion>) {
  const entries: Entry[] = []
  for (const [path, motion] of Object.entries(parts)) {
    if (!motion?.id) continue
    if (!path.endsWith("/" + layers[motion.layer] + "/" + motion.id + ".ts"))
      throw new Error("Move " + path + " to kit/" + layers[motion.layer] + "/" + motion.id + ".ts, or correct its layer or id.")
    entries.push({ ...motion, backbone: backboneInfo(motion), path })
  }
  const byId = new Map(entries.map((entry) => [entry.id, entry]))
  const highlights = new Set(featured)
  const ordered = featured.flatMap((id) => byId.get(id) ?? [])
  const rest = layerNames.map((name) => entries.filter((entry) => entry.layer === name && !highlights.has(entry.id)))
  while (rest.some((row) => row.length)) {
    for (const row of rest) if (row.length) ordered.push(row.shift()!)
  }
  return ordered
}
