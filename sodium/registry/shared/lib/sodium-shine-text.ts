import { definePrimitive } from "@ui-sdk/core"
import { observeMotion } from "./sodium-ambient-motion"

export type ShineTextOptions = {
  mode?: "sweep" | "drift"
  trigger?: "loop" | "hover" | "view" | "manual"
  active?: boolean
  replayKey?: number
}
export const shineTextPrimitive = definePrimitive({
  name: "shine-text",
  controlled: ["mode", "active"],
  options: { mode: "string", trigger: "string", active: "boolean", replayKey: "number" },
  state: (options: ShineTextOptions) => ({
    mode: options.mode ?? "sweep",
    trigger: options.trigger ?? "loop",
    active: options.active ?? (options.trigger === undefined || options.trigger === "loop"),
    pass: false,
    paused: false,
  }),
  sync: (options) => ({
    mode: options.mode ?? "sweep",
    trigger: options.trigger ?? "loop",
    ...(options.active === undefined
      ? {}
      : { active: options.active, ...(options.active ? {} : { pass: false, paused: false }) }),
  }),
  api: (context) => {
    let replay: (() => void) | undefined
    const play = () => {
      context.store.set({ active: true, paused: false, pass: true })
      replay?.()
    }
    let key = context.options().replayKey
    let trigger = context.options().trigger
    context.onOptions((options) => {
      if (options.trigger !== trigger) {
        trigger = options.trigger
        context.store.set({ active: options.active ?? (!trigger || trigger === "loop"), pass: false, paused: false })
      }
      if (options.replayKey !== key) {
        key = options.replayKey
        play()
      }
    })
    return {
      play,
      pause: () => {
        if (context.store.get().active) context.store.set({ paused: true, active: false })
      },
      resume: () => context.store.set({ paused: false, active: true }),
      finish: () =>
        context.store.set({
          pass: false,
          active:
            context.options().active ??
            (context.options().trigger === "loop" || context.options().trigger === undefined),
        }),
      setReplay: (fn?: () => void) => {
        replay = fn
      },
    }
  },
  agent: { actions: ["play", "pause", "resume"] },
  slots: (slot) => ({
    root: slot<{}, { mode: string; active: boolean }>({
      role: "group",
      attrs: (s) => ({
        "data-mode": s.mode,
        "data-trigger": s.trigger,
        "data-active": s.active ? "" : undefined,
        "data-pass": s.pass ? "" : undefined,
        "data-paused": s.paused ? "" : undefined,
      }),
      state: (s) => ({ mode: s.mode, active: s.active }),
      bind: (el, { api, store }) => {
        let seen = false
        const stop = observeMotion(el, (visible) => {
          if (visible && !seen && store.get().trigger === "view") {
            seen = true
            api.play()
          }
        })
        const target = el.closest("a,button") ?? el
        const start = () => {
          if (store.get().trigger === "hover" && !store.get().paused) api.play()
        }
        const end = (event: AnimationEvent) => {
          if (
            event.animationName === "sd-shine-pass" &&
            (event.target as HTMLElement).hasAttribute("data-sd-shine-band")
          )
            api.finish()
        }
        api.setReplay(() => {
          const layers = el.querySelectorAll<HTMLElement>("[data-sd-shine-band], [data-sd-shine-layer]")
          // Restart both counter-translated layers in the same frame.
          layers.forEach((layer) => {
            layer.style.animationName = "none"
          })
          void el.offsetWidth
          layers.forEach((layer) => {
            layer.style.animationName = ""
          })
        })
        target.addEventListener("pointerenter", start)
        target.addEventListener("focusin", start)
        el.addEventListener("animationend", end)
        return () => {
          stop()
          api.setReplay()
          target.removeEventListener("pointerenter", start)
          target.removeEventListener("focusin", start)
          el.removeEventListener("animationend", end)
        }
      },
    }),
  }),
})
