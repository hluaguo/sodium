import { lazy } from "solid-js"
import examples from "virtual:sodium-docs/examples"

export const previewDemos = Object.fromEntries(
  Object.entries(examples).map(([id, example]) => [
    id,
    lazy(async () => ({ default: (await example.load()).Example })),
  ]),
)

export function prefetchComponent(id: string) {
  void previewDemos[id]?.preload().catch(() => {})
}
