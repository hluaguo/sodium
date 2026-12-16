import { createComponent, lazy, merge } from "solid-js"
import { previewHref } from "../../sodium/registry/contracts"
import examples from "virtual:sodium-docs/examples"

export async function loadPreviewDemo(id: string) {
  const example = examples[id]
  if (!example) return undefined
  const { Example } = await example.load()
  if (!example.template) return Example
  const shareBase = new URL(previewHref(id), location.origin).href
  return (props: Parameters<typeof Example>[0]) => createComponent(Example, merge(props, { shareBase }))
}

export const previewDemos = Object.fromEntries(
  Object.entries(examples).map(([id, example]) => [
    id,
    lazy(async () => {
      const { Example } = await example.load()
      if (!example.template) return { default: Example }
      const shareBase = new URL(previewHref(id), location.origin).href
      return {
        default: (props: Parameters<typeof Example>[0]) => createComponent(Example, merge(props, { shareBase })),
      }
    }),
  ]),
)
