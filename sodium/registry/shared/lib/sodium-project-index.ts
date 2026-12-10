import { definePrimitive } from "@ui-sdk/core"
import { observeMotion } from "./sodium-ambient-motion"

export type ProjectIndexItem = {
  id: string
  title: string
  detail?: string
  href: string
  image: { src: string; alt: string }
}
export type ProjectIndexOptions = {
  projects: ProjectIndexItem[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
}
const resolve = (options: ProjectIndexOptions, value?: string) =>
  options.projects.some((item) => item.id === value) ? value! : (options.projects[0]?.id ?? "")

export const projectIndexPrimitive = definePrimitive({
  name: "project-index",
  controlled: ["value"],
  options: {
    projects: "value",
    value: "string",
    defaultValue: "string",
    onValueChange: "callback",
  },
  state: (options: ProjectIndexOptions) => ({ value: resolve(options, options.value ?? options.defaultValue) }),
  sync: (options) => (options.value === undefined ? {} : { value: resolve(options, options.value) }),
  api: (context) => {
    const preview = (value: string) => {
      const options = context.options()
      if (!options.projects.some((item) => item.id === value) || context.store.get().value === value) return
      if (options.value === undefined) context.store.set({ value })
      options.onValueChange?.(value)
    }
    context.onOptions((options) => {
      if (options.value !== undefined) return
      const value = resolve(options, context.store.get().value)
      if (value !== context.store.get().value) context.store.set({ value })
    })
    return { preview }
  },
  agent: { actions: ["preview"] },
  slots: (slot) => ({
    root: slot<{}, { value: string }>({
      role: "region",
      state: (state) => state,
      bind: (el) => observeMotion(el),
    }),
    link: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({ "data-previewing": state.value === part.key ? "" : undefined }),
      on: {
        pointerenter: (event, { api, key }) => {
          if ((event as PointerEvent).pointerType !== "touch") api.preview(key)
        },
        focusin: (_event, { api, key }) => api.preview(key),
      },
    }),
  }),
})
