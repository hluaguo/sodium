import { definePrimitive } from "@ui-sdk/core"
import { observeMotion } from "./sodium-ambient-motion"

export type BorderGlowOptions = { traceCard?: string; traceKey?: number }
type CardOptions = { value: string; trace?: boolean; loop?: boolean }
export const borderGlowPrimitive = definePrimitive({
  name: "border-glow",
  controlled: ["activeCard"],
  options: { traceCard: "string", traceKey: "number" },
  state: (_options: BorderGlowOptions) => ({ activeCard: "" }),
  api: (context) => {
    const cards = new Map<string, HTMLElement>()
    const rects = new Map<string, DOMRect>()
    const trace = (id: string) => {
      const card = cards.get(id)
      if (!card) return
      card.removeAttribute("data-state")
      void card.offsetWidth
      card.setAttribute("data-state", "tracing")
      context.store.set({ activeCard: id })
    }
    const clear = () => {
      cards.forEach((card) => {
        card.removeAttribute("data-state")
        card.setAttribute("data-loop-cleared", "")
        card.style.setProperty("--sd-glow-opacity", "0")
      })
      context.store.set({ activeCard: "" })
    }
    let key = context.options().traceKey
    context.onOptions((options) => {
      if (options.traceKey !== key) {
        key = options.traceKey
        if (options.traceCard) trace(options.traceCard)
      }
    })
    return {
      trace,
      clear,
      cards,
      rects,
      active: (id: string) => {
        if (context.store.get().activeCard !== id) context.store.set({ activeCard: id })
      },
    }
  },
  agent: { actions: ["trace", "clear"] },
  slots: (slot) => ({
    root: slot<{}, { activeCard: string }>({
      role: "group",
      state: (s) => ({ activeCard: s.activeCard }),
      bind: (el, { api }) => {
        let visible = false
        let x = 0,
          y = 0,
          frame = 0
        const angles = new Map<string, number>()
        let lastFrame = 0
        const reset = () => {
          cancelAnimationFrame(frame)
          frame = 0
          lastFrame = 0
          angles.clear()
          api.cards.forEach((card) => card.style.setProperty("--sd-glow-opacity", "0"))
          if (![...api.cards.values()].some((card) => card.getAttribute("data-state") === "tracing")) api.active("")
        }
        const stop = observeMotion(el, (v) => {
          visible = v
          if (!v) reset()
        })
        const media = matchMedia("(prefers-reduced-motion: reduce)")
        const update = (now: number) => {
          frame = 0
          if (!visible || media.matches) return
          el.style.setProperty("--sd-glow-x", `${x}px`)
          el.style.setProperty("--sd-glow-y", `${y}px`)
          const reach = Math.max(1, Number.parseFloat(getComputedStyle(el).getPropertyValue("--sd-glow-reach")) || 120)
          const amount = 1 - Math.pow(0.72, lastFrame ? Math.max(1, now - lastFrame) / (1000 / 60) : 1)
          lastFrame = now
          let settling = false
          let nearest = reach
          let active = ""
          api.cards.forEach((card, id) => {
            if (card.hasAttribute("data-offscreen")) return
            const r = api.rects.get(id) ?? card.getBoundingClientRect()
            api.rects.set(id, r)
            const distance = Math.hypot(Math.max(r.left - x, x - r.right, 0), Math.max(r.top - y, y - r.bottom, 0))
            const angle = (Math.atan2(y - (r.top + r.height / 2), x - (r.left + r.width / 2)) * 180) / Math.PI + 90
            const current = angles.get(id) ?? angle
            const delta = ((angle - current + 540) % 360) - 180
            const next = Math.abs(delta) <= 0.5 ? current + delta : current + delta * amount
            const normalized = ((next % 360) + 360) % 360
            angles.set(id, normalized)
            settling ||= Math.abs(delta) > 0.5
            card.style.setProperty("--sd-glow-angle", `${normalized}deg`)
            card.style.setProperty("--sd-glow-opacity", String(Math.max(0, 1 - distance / reach)))
            if (distance < nearest) {
              nearest = distance
              active = id
            }
          })
          if (![...api.cards.values()].some((card) => card.getAttribute("data-state") === "tracing")) api.active(active)
          if (settling) frame = requestAnimationFrame(update)
          else lastFrame = 0
        }
        const invalidate = () => api.rects.clear()
        const move = (e: PointerEvent) => {
          if (e.pointerType === "touch" || !visible || media.matches) return
          x = e.clientX
          y = e.clientY
          if (!frame) frame = requestAnimationFrame(update)
        }
        el.ownerDocument.addEventListener("scroll", invalidate, true)
        window.addEventListener("resize", invalidate)
        el.addEventListener("pointermove", move)
        el.addEventListener("pointerleave", reset)
        media.addEventListener("change", reset)
        return () => {
          stop()
          reset()
          el.ownerDocument.removeEventListener("scroll", invalidate, true)
          window.removeEventListener("resize", invalidate)
          el.removeEventListener("pointermove", move)
          el.removeEventListener("pointerleave", reset)
          media.removeEventListener("change", reset)
        }
      },
    }),
    card: slot<CardOptions>({
      props: { value: "string", trace: "boolean", loop: "boolean" },
      attrs: (_s, { props: p }) => ({ "data-card-id": p.value, "data-loop": p.loop ? "" : undefined }),
      bind: (el, { api, props }) => {
        const id = props.value
        api.cards.set(id, el)
        el.style.setProperty("--sd-glow-opacity", "0")
        const resize = new ResizeObserver(([entry]) => {
          api.rects.clear()
          const { width, height } = entry.contentRect
          el.style.setProperty("--_glow-diameter", Math.ceil(Math.hypot(width + 40, height + 40)) + "px")
        })
        resize.observe(el)
        let seen = false
        const stop = observeMotion(el, (visible) => {
          api.rects.delete(id)
          if (visible && !seen && props.trace && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
            seen = true
            api.trace(id)
          }
        })
        const end = (e: AnimationEvent) => {
          if (e.animationName === "sd-border-trace" || e.animationName === "sd-border-static-trace") {
            el.removeAttribute("data-state")
            api.active("")
          }
        }
        el.addEventListener("animationend", end)
        return () => {
          stop()
          resize.disconnect()
          api.cards.delete(id)
          api.rects.delete(id)
          el.removeEventListener("animationend", end)
        }
      },
    }),
  }),
})
