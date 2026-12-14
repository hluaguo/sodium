import { createChange, definePrimitive } from "@ui-sdk/core"

export type HighlightVariant = "highlight" | "underline" | "outline"
export type HighlightTone = "neutral" | "warning" | "success" | "danger"
export type TextHighlightOptions = {
  variant?: HighlightVariant
  tone?: HighlightTone
  trigger?: "view" | "manual"
  active?: boolean
  defaultActive?: boolean
  onActiveChange?: (active: boolean) => void
}

export const textHighlightPrimitive = definePrimitive({
  name: "text-highlight",
  options: {
    variant: "string",
    tone: "string",
    trigger: "string",
    active: "boolean",
    defaultActive: "boolean",
    onActiveChange: "callback",
  },
  controlled: ["active", "text"],
  state: (options: TextHighlightOptions) => ({ active: options.active ?? options.defaultActive ?? false, text: "" }),
  sync: (options) => (options.active === undefined ? {} : { active: options.active }),
  api: (context) => {
    const change = createChange(context)
    const show = () => change("active", true, { reason: "show" })
    const hide = () => change("active", false, { reason: "hide" })
    return {
      show,
      hide,
      toggle: () => (context.store.get().active ? hide() : show()),
      mount(root: HTMLElement) {
        let frame = 0,
          disposed = false
        let observed = false
        const measure = () => {
          if (disposed) return
          const content = root.querySelector<HTMLElement>("[data-sd-highlight-text]")
          const art = root.querySelector<HTMLElement>("[data-sd-highlight-art]")
          if (!content || !art) return
          const range = document.createRange()
          range.selectNodeContents(content)
          const origin = art.getBoundingClientRect()
          const scale = origin.width || 1
          const lines: { left: number; top: number; right: number; bottom: number }[] = []
          for (const rect of range.getClientRects()) {
            if (!rect.width || !rect.height) continue
            const line = lines.find((line) => Math.abs(line.top - rect.top) < 2)
            if (line) {
              line.left = Math.min(line.left, rect.left)
              line.right = Math.max(line.right, rect.right)
              line.bottom = Math.max(line.bottom, rect.bottom)
            } else lines.push({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom })
          }
          const existing = Array.from(art.children) as HTMLElement[]
          lines.forEach((line, index) => {
            const stroke = existing[index] ?? document.createElement("span")
            stroke.dataset.sdHighlightStroke = ""
            stroke.style.left = `${Math.round((line.left - origin.left) / scale)}px`
            stroke.style.top = `${Math.round((line.top - origin.top) / scale)}px`
            stroke.style.width = `${Math.round((line.right - line.left) / scale)}px`
            stroke.style.height = `${Math.round((line.bottom - line.top) / scale)}px`
            stroke.style.setProperty("--_index", String(index))
            if (!existing[index]) art.append(stroke)
          })
          existing.slice(lines.length).forEach((stroke) => stroke.remove())
          const text = content.textContent ?? ""
          if (text !== context.store.get().text) context.store.set({ text })
        }
        const schedule = () => {
          cancelAnimationFrame(frame)
          frame = requestAnimationFrame(measure)
        }
        const resize = new ResizeObserver(schedule)
        resize.observe(root.parentElement ?? root)
        const mutation = new MutationObserver(schedule)
        const content = root.querySelector("[data-sd-highlight-text]")
        if (content) mutation.observe(content, { childList: true, subtree: true, characterData: true })
        const intersection = new IntersectionObserver(
          (entries) => {
            if (!observed && entries.at(-1)!.intersectionRatio >= 0.6 && context.options().trigger !== "manual") {
              observed = true
              show()
              intersection.disconnect()
            }
          },
          { threshold: 0.6 },
        )
        intersection.observe(root)
        void document.fonts.ready.then(schedule)
        schedule()
        return () => {
          disposed = true
          cancelAnimationFrame(frame)
          resize.disconnect()
          mutation.disconnect()
          intersection.disconnect()
        }
      },
    }
  },
  agent: { actions: ["show", "hide", "toggle"] },
  slots: (slot) => ({
    root: slot<{}, { active: boolean; text: string }>({
      state: (state) => ({ active: state.active, text: state.text }),
      attrs: (state) => ({ "data-active": state.active ? "" : undefined, "aria-label": state.text || undefined }),
      bind: (el, { api }) => api.mount(el),
    }),
  }),
})
