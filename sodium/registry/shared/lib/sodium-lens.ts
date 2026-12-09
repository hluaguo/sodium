import { announce, definePrimitive, prepareAnnouncements } from "@ui-sdk/core"

export type LensPosition = { x: number; y: number }
export type LensOptions = {
  zoom?: number
  defaultZoom?: number
  onZoomChange?: (zoom: number) => void
  position?: LensPosition
  defaultPosition?: LensPosition
  onPositionChange?: (position: LensPosition) => void
  keyboardOnly?: boolean
  revealOnZoom?: boolean
  defaultVisible?: boolean
}
const clamp = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0.5))
const point = (p?: LensPosition) => ({ x: clamp(p?.x ?? 0.5), y: clamp(p?.y ?? 0.5) })
const zoom = (z?: number) => Math.max(1.5, Math.min(3, Number.isFinite(z) ? z! : 2))
export function lensReadout(p: LensPosition, z: number) {
  return `${Math.round(p.x * 100)}% across, ${Math.round(p.y * 100)}% down, ${z}× zoom`
}
export const lensPrimitive = definePrimitive({
  name: "lens",
  controlled: ["position", "zoom", "visible"],
  options: {
    zoom: "number",
    defaultZoom: "number",
    onZoomChange: "callback",
    position: "value",
    defaultPosition: "value",
    onPositionChange: "callback",
    keyboardOnly: "boolean",
    revealOnZoom: "boolean",
    defaultVisible: "boolean",
  },
  state: (options: LensOptions) => ({
    position: point(options.position ?? options.defaultPosition),
    zoom: zoom(options.zoom ?? options.defaultZoom),
    visible: options.defaultVisible === true,
  }),
  sync: (options) => ({
    ...(options.position ? { position: point(options.position) } : {}),
    ...(options.zoom === undefined ? {} : { zoom: zoom(options.zoom) }),
  }),
  api: (context) => {
    let controlledZoom = context.options().zoom
    context.onOptions((options) => {
      if (options.zoom !== controlledZoom) {
        const before = controlledZoom
        controlledZoom = options.zoom
        if (before !== undefined && options.revealOnZoom) context.store.set({ visible: true })
      }
    })
    return {
      moveTo(x: number, y: number) {
        const position = point({ x, y })
        if (context.options().position === undefined) context.store.set({ position })
        context.options().onPositionChange?.(position)
      },
      setZoom(z: number) {
        const next = zoom(z)
        if (context.options().zoom === undefined)
          context.store.set({ zoom: next, ...(context.options().revealOnZoom ? { visible: true } : {}) })
        context.options().onZoomChange?.(next)
      },
      show: () => context.store.set({ visible: true }),
      hide: () => context.store.set({ visible: false }),
      keyboardOnly: () => context.options().keyboardOnly,
    }
  },
  agent: { actions: ["moveTo", "setZoom", "show", "hide"] },
  slots: (slot) => ({
    root: slot<{}, { position: LensPosition; zoom: number; visible: boolean }>({
      role: "group",
      focus: "tab-stop",
      keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "=", "-", "Escape"],
      attrs: (s) => ({
        tabindex: "0",
        "aria-roledescription": "magnifier",
        "aria-description": "Use arrow keys to move, plus or minus to zoom, and Escape to hide.",
        "data-visible": s.visible ? "" : undefined,
      }),
      state: (s) => ({ position: s.position, zoom: s.zoom, visible: s.visible }),
      on: {
        keydown: (event, { api, store }) => {
          const e = event as KeyboardEvent
          const step = e.shiftKey ? 0.12 : 0.04
          const s = store.get()
          const delta: Record<string, [number, number]> = {
            ArrowLeft: [-step, 0],
            ArrowRight: [step, 0],
            ArrowUp: [0, -step],
            ArrowDown: [0, step],
          }
          if (e.key === "Escape") api.hide()
          else if (delta[e.key]) {
            api.show()
            api.moveTo(s.position.x + delta[e.key][0], s.position.y + delta[e.key][1])
          } else if (e.key === "+" || e.key === "=" || e.key === "-") {
            api.show()
            api.setZoom(
              e.key === "-" ? ([3, 2, 1.5].find((z) => z < s.zoom) ?? 1.5) : ([1.5, 2, 3].find((z) => z > s.zoom) ?? 3),
            )
          } else return
          e.preventDefault()
          const next = store.get()
          announce(next.visible ? "Magnifier at " + lensReadout(next.position, next.zoom) : "Magnifier hidden")
        },
      },
      bind: (el, { api, store }) => {
        prepareAnnouncements(el.ownerDocument)
        let touch: number | undefined
        let hold: ReturnType<typeof setTimeout> | undefined
        let startX = 0,
          startY = 0
        const move = (e: PointerEvent) => {
          if (api.keyboardOnly()) return
          if (e.pointerType === "touch") {
            if (touch !== e.pointerId) return
            if (hold !== undefined) {
              if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) finish()
              return
            }
          } else api.show()
          const r = el.getBoundingClientRect()
          api.moveTo((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
        }
        const finish = () => {
          clearTimeout(hold)
          hold = undefined
          touch = undefined
          el.removeAttribute("data-touch-active")
          api.hide()
        }
        const down = (e: PointerEvent) => {
          if (api.keyboardOnly() || e.pointerType !== "touch") return
          touch = e.pointerId
          startX = e.clientX
          startY = e.clientY
          hold = setTimeout(() => {
            hold = undefined
            el.setAttribute("data-touch-active", "")
            el.setPointerCapture(e.pointerId)
            api.show()
            move(e)
          }, 220)
        }
        const finishTouch = (e: PointerEvent) => {
          if (touch === e.pointerId) finish()
        }
        const focus = () => {
          api.show()
          const s = store.get()
          announce("Magnifier at " + lensReadout(s.position, s.zoom))
        }
        const leave = (e: PointerEvent) => {
          if (e.pointerType !== "touch" && !el.matches(":focus-visible")) api.hide()
        }
        const preventScroll = (e: TouchEvent) => {
          if (el.hasAttribute("data-touch-active")) e.preventDefault()
        }
        el.addEventListener("pointermove", move)
        el.addEventListener("pointerleave", leave)
        el.addEventListener("pointerdown", down)
        el.addEventListener("pointerup", finishTouch)
        el.addEventListener("pointercancel", finishTouch)
        el.addEventListener("lostpointercapture", finishTouch)
        el.addEventListener("touchmove", preventScroll, { passive: false })
        el.addEventListener("focus", focus)
        el.addEventListener("blur", finish)
        return () => {
          clearTimeout(hold)
          el.removeEventListener("pointermove", move)
          el.removeEventListener("pointerleave", leave)
          el.removeEventListener("pointerdown", down)
          el.removeEventListener("pointerup", finishTouch)
          el.removeEventListener("pointercancel", finishTouch)
          el.removeEventListener("lostpointercapture", finishTouch)
          el.removeEventListener("touchmove", preventScroll)
          el.removeEventListener("focus", focus)
          el.removeEventListener("blur", finish)
        }
      },
    }),
  }),
})
