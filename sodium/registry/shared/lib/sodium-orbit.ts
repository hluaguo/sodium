import { createChange, definePrimitive } from "@ui-sdk/core"

export type OrbitOptions = {
  paused?: boolean
  defaultPaused?: boolean
  onPausedChange?: (paused: boolean) => void
  items?: { id: string; label: string }[]
}

/** Radii are CSS pixels at the full-size stage. Keep the inner ring clear of the centre. */
export const orbitRadius = (radius: number | undefined, index: number) =>
  Math.max(80, radius ?? (index === 0 ? 88 : 80 + index * 64))

export const orbitPrimitive = definePrimitive({
  name: "orbit",
  options: { paused: "boolean", defaultPaused: "boolean", onPausedChange: "callback", items: "value" },
  controlled: ["paused"],
  state: (options: OrbitOptions) => ({
    paused: options.paused ?? options.defaultPaused ?? false,
    items: options.items ?? [],
  }),
  sync: (options) => ({
    ...(options.paused === undefined ? {} : { paused: options.paused }),
    items: options.items ?? [],
  }),
  api: (context) => {
    const change = createChange(context)
    return {
      pause: () => change("paused", true, { reason: "pause" }),
      play: () => change("paused", false, { reason: "play" }),
      items: () => context.store.get().items.map(({ id, label }) => ({ value: id, label })),
      focusItem(id: string) {
        const el = Array.from(context.element("root")?.querySelectorAll<HTMLElement>("[data-orbit-id]") ?? []).find(
          (item) => item.dataset.orbitId === id,
        )
        el?.focus()
      },
    }
  },
  agent: { actions: ["pause", "play", "focusItem"], items: (api) => api.items() },
  slots: (slot) => ({
    root: slot<{}, { paused: boolean; items: { id: string; label: string }[] }>({
      role: "region",
      state: (state) => ({ paused: state.paused, items: state.items }),
      attrs: (state) => ({ "data-paused": state.paused ? "" : undefined }),
      bind: (el) => {
        let visible = false
        const update = () => el.toggleAttribute("data-held", !visible || document.hidden)
        const observer = new IntersectionObserver(([entry]) => {
          visible = !!entry?.isIntersecting
          update()
        })
        observer.observe(el)
        document.addEventListener("visibilitychange", update)
        update()
        return () => {
          observer.disconnect()
          document.removeEventListener("visibilitychange", update)
        }
      },
    }),
    playback: slot({ press: ({ api, store }) => (store.get().paused ? api.play() : api.pause()) }),
  }),
})
