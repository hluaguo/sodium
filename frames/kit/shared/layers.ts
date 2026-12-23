export const layers = {
  Primitives: "primitives",
  Sculptures: "sculptures",
  Motions: "motions",
  Transitions: "transitions",
  Sequences: "sequences",
  BGM: "bgm",
} as const
export type Layer = keyof typeof layers
export const layerNames = Object.keys(layers) as Layer[]
export const folders = Object.values(layers)
