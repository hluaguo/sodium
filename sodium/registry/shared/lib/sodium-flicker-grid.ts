import { createChange, definePrimitive } from "@ui-sdk/core"
import { observeMotion } from "./sodium-ambient-motion"

export type FlickerGridOptions = {
  text?: string
  /** Sample artwork in centered, aspect-preserving coordinates; 0 is field, 1 is full ink. */
  mask?: (x: number, y: number) => number
  cellSize?: number
  gap?: number
  interactive?: boolean
  /** Light a decaying trail under the pointer without the pulse button or press ripple. */
  trail?: boolean
  paused?: boolean
  defaultPaused?: boolean
  onPausedChange?: (paused: boolean) => void
}

function milliseconds(value: string) {
  return parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000)
}

/** The canvas owns only decorative pixels; the foreground is ordinary DOM. */
export const flickerGridPrimitive = definePrimitive({
  name: "flicker-grid",
  options: {
    text: "string",
    mask: "value",
    cellSize: "number",
    gap: "number",
    interactive: "boolean",
    trail: "boolean",
    paused: "boolean",
    defaultPaused: "boolean",
    onPausedChange: "callback",
  },
  controlled: ["paused"],
  state: (options: FlickerGridOptions) => ({ paused: options.paused ?? options.defaultPaused ?? false }),
  sync: (options) => (options.paused === undefined ? {} : { paused: options.paused }),
  api: (context) => {
    const change = createChange(context)
    let fire: ((x: number, y: number) => void) | undefined
    return {
      pause: () => change("paused", true, { reason: "pause" }),
      play: () => change("paused", false, { reason: "play" }),
      pulse: (x = 0.5, y = 0.5) => fire?.(Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))),
      mount(canvas: HTMLCanvasElement) {
        const root = canvas.parentElement!
        const ctx = canvas.getContext("2d")
        if (!ctx) return
        const reduced = matchMedia("(prefers-reduced-motion: reduce)")
        const dark = matchMedia("(prefers-color-scheme: dark)")
        let width = 0,
          height = 0,
          size = 4,
          pitch = 8,
          columns = 0,
          rows = 0
        let color = "",
          seed = 42,
          duration = 840,
          fieldStrength = 1,
          wordStrength = 1,
          artworkStrength = 1,
          flickerRate = 150,
          rippleStrength = 0.95,
          rippleWidth = 3,
          trailStrength = 0.72,
          trailDuration = 420
        let tiers: Float32Array = new Float32Array(0)
        // 0 = field, 1 = inside a glyph, 2 = one-cell halo around a glyph.
        let lit: Uint8Array = new Uint8Array(0)
        let artwork = new Float32Array(0)
        let artworkActive = false
        let protectedCells: Uint8Array = new Uint8Array(0)
        let ink = ""
        let visible = false,
          disposed = false,
          frame = 0,
          lastTick = 0
        const trail = new Map<number, number>()
        let previousPointer: { x: number; y: number } | undefined
        let ripple: { x: number; y: number; start: number } | undefined
        const random = () => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          return seed / 4294967296
        }
        // Glyph cells flicker only among bright foreground tiers; the halo stays near-dark so the
        // letterforms separate cleanly from the dimmer muted field around them.
        const tier = (i: number) =>
          artworkActive && artwork[i]! > 0
            ? Math.min(1, artwork[i]! * artworkStrength * (0.84 + random() * 0.16))
            : lit[i] === 1
              ? Math.min(1, (0.82 + Math.floor(random() * 3) * 0.09) * wordStrength)
              : lit[i] === 2
                ? 0.03
                : Math.min(1, [0.06, 0.13, 0.22][Math.floor(random() * 3)]! * fieldStrength)
        const draw = (now: number) => {
          ctx.clearRect(0, 0, width, height)
          const progress = ripple ? Math.min(1, (now - ripple.start) / duration) : 1
          const distance = ripple
            ? Math.hypot(Math.max(ripple.x, width - ripple.x), Math.max(ripple.y, height - ripple.y))
            : 0
          for (const [i, start] of trail) if (now - start >= trailDuration) trail.delete(i)
          for (let i = 0; i < tiers.length; i++) {
            const x = (i % columns) * pitch,
              y = Math.floor(i / columns) * pitch
            const alpha = protectedCells[i] ? Math.min(tiers[i]!, 0.15) : tiers[i]!
            let boost = 0
            if (ripple && progress < 1) {
              // Sculptural masks use one directional light pass across the art, not a radial burst.
              const span = Math.min(width, height)
              const delta = artworkActive
                ? Math.abs(x - (width / 2 - span / 2 + progress * span))
                : Math.abs(Math.hypot(x - ripple.x, y - ripple.y) - progress * distance)
              const envelope = Math.min(1, (1 - progress) * 4)
              boost =
                rippleStrength *
                (reduced.matches ? 1 - progress : Math.max(0, 1 - delta / ((pitch * rippleWidth) / 2)) * envelope)
            }
            const start = trail.get(i)
            if (start !== undefined)
              boost = Math.max(boost, trailStrength * Math.max(0, 1 - (now - start) / trailDuration))
            if (artworkActive) boost *= Math.min(1, artwork[i]! * 1.8)
            // Keep the word's one-cell halo legible even while a wave crosses it.
            if (lit[i] === 2) boost *= 0.25
            if (protectedCells[i]) boost *= 0.12
            ctx.globalAlpha = alpha
            ctx.fillStyle = lit[i] === 1 || (artworkActive && artwork[i]! > 0) ? ink : color
            ctx.fillRect(x, y, size, size)
            if (boost > 0) {
              ctx.fillStyle = ink
              ctx.globalAlpha = Math.min(1, boost)
              ctx.fillRect(x, y, size, size)
            }
          }
          if (progress === 1) ripple = undefined
          ctx.globalAlpha = 1
        }
        const running = () =>
          visible && ((!reduced.matches && !context.store.get().paused) || !!ripple || trail.size > 0)
        const schedule = () => {
          if (!frame && running() && !disposed) frame = requestAnimationFrame(tick)
        }
        // Quiet background updates at a low, tunable cadence rather than rolling the entire field each frame.
        function tick(now: number) {
          frame = 0
          if (!running()) return
          if (!reduced.matches && !context.store.get().paused && now - lastTick >= flickerRate) {
            lastTick = now
            for (let n = 0; n < Math.ceil(tiers.length * 0.03); n++) {
              const i = Math.floor(random() * tiers.length)
              tiers[i] = tier(i)
            }
            draw(now)
          } else if (ripple || trail.size) draw(now)
          schedule()
        }
        const resize = () => {
          if (disposed) return
          const options = context.options()
          width = root.clientWidth
          height = root.clientHeight
          const dpr = devicePixelRatio || 1
          canvas.width = Math.round(width * dpr)
          canvas.height = Math.round(height * dpr)
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          const style = getComputedStyle(root)
          const number = (name: string, fallback: number) => {
            const value = parseFloat(style.getPropertyValue("--sd-flicker-grid-" + name))
            return Number.isFinite(value) ? Math.max(0, value) : fallback
          }
          const time = (name: string, fallback: number) => {
            const value = milliseconds(style.getPropertyValue("--sd-flicker-grid-" + name))
            return Number.isFinite(value) ? Math.max(1, value) : fallback
          }
          fieldStrength = number("field-strength", 1)
          wordStrength = number("word-strength", 1)
          artworkStrength = number("artwork-strength", 1)
          flickerRate = time("flicker-rate", 150)
          rippleStrength = number("ripple-strength", 0.95)
          rippleWidth = Math.max(0.25, number("ripple-width", 3))
          trailStrength = number("trail-strength", 0.72)
          trailDuration = time("trail-duration", 420)
          trail.clear()
          previousPointer = undefined
          color = style.color
          ink = style.getPropertyValue("--sd-fg").trim() || color
          duration = reduced.matches
            ? milliseconds(style.getPropertyValue("--sd-duration-fast"))
            : milliseconds(style.getPropertyValue("--sd-duration-scene")) * 2
          size = Math.max(4, Math.round((options.cellSize ?? 4) / 4) * 4)
          pitch = size + Math.max(0, Math.round((options.gap ?? 4) / 4) * 4)
          columns = Math.ceil(width / pitch)
          rows = Math.ceil(height / pitch)
          tiers = new Float32Array(columns * rows)
          lit = new Uint8Array(tiers.length)
          artwork = new Float32Array(tiers.length)
          artworkActive = !!options.mask && !options.text && width > 0 && height > 0
          if (artworkActive) {
            const radius = Math.min(width, height) / 2
            for (let i = 0; i < artwork.length; i++) {
              const x = ((i % columns) * pitch + size / 2 - width / 2) / radius
              const y = (Math.floor(i / columns) * pitch + size / 2 - height / 2) / radius
              const intensity = options.mask!(x, y)
              artwork[i] = Number.isFinite(intensity) ? Math.max(0, Math.min(1, intensity)) : 0
            }
          }
          seed = 42
          // Preserve contrast under real foreground text, not a rectangular scrim.
          // Cache the text's cells at resize/font readiness; each frame only reads the mask.
          protectedCells = new Uint8Array(tiers.length)
          const content = root.querySelector("[data-sd-flicker-content]")
          if (content && width && height) {
            const bounds = root.getBoundingClientRect()
            const sx = width / bounds.width,
              sy = height / bounds.height
            const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT)
            const range = document.createRange()
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
              if (!node.textContent?.trim()) continue
              range.selectNodeContents(node)
              for (const rect of range.getClientRects()) {
                const left = Math.max(0, Math.floor(((rect.left - bounds.left) * sx - 4) / pitch))
                const right = Math.min(columns - 1, Math.ceil(((rect.right - bounds.left) * sx + 4) / pitch))
                const top = Math.max(0, Math.floor(((rect.top - bounds.top) * sy - 4) / pitch))
                const bottom = Math.min(rows - 1, Math.ceil(((rect.bottom - bounds.top) * sy + 4) / pitch))
                for (let r = top; r <= bottom; r++)
                  for (let c = left; c <= right; c++) protectedCells[r * columns + c] = 1
              }
            }
          }
          if (options.text && width && height) {
            const mask = document.createElement("canvas")
            mask.width = width
            mask.height = height
            const m = mask.getContext("2d")!
            const font = style.getPropertyValue("--sd-font") || "sans-serif"
            let fontSize = Math.min(height * 0.42, width * 0.28)
            m.font = `800 ${fontSize}px ${font}`
            fontSize *= Math.min(1, (width * 0.86) / m.measureText(options.text).width)
            m.font = `800 ${fontSize}px ${font}`
            m.textAlign = "center"
            m.textBaseline = "middle"
            m.fillText(options.text, width / 2, height * 0.55)
            const pixels = m.getImageData(0, 0, width, height).data
            for (let i = 0; i < lit.length; i++) {
              const x = Math.floor((i % columns) * pitch + size / 2)
              const y = Math.floor(Math.floor(i / columns) * pitch + size / 2)
              lit[i] = x < width && y < height && pixels[(y * width + x) * 4 + 3]! > 127 ? 1 : 0
            }
            for (let i = 0; i < lit.length; i++) {
              if (lit[i]) continue
              const c = i % columns,
                r = Math.floor(i / columns)
              for (let dy = -1; dy <= 1 && !lit[i]; dy++)
                for (let dx = -1; dx <= 1; dx++) {
                  const cc = c + dx,
                    rr = r + dy
                  if (cc >= 0 && cc < columns && rr >= 0 && rr < rows && lit[rr * columns + cc] === 1) {
                    lit[i] = 2
                    break
                  }
                }
            }
          }
          for (let i = 0; i < tiers.length; i++) tiers[i] = tier(i)
          draw(performance.now())
          schedule()
        }
        const hold = () => {
          if (!running()) {
            cancelAnimationFrame(frame)
            frame = 0
            ripple = undefined
            trail.clear()
            previousPointer = undefined
            draw(performance.now())
          }
          schedule()
        }
        const stopObserving = observeMotion(root, (active) => {
          visible = active
          hold()
        })
        const ro = new ResizeObserver(resize)
        const theme = new MutationObserver(resize)
        const contentObserver = new MutationObserver(resize)
        const content = root.querySelector("[data-sd-flicker-content]")
        if (content) contentObserver.observe(content, { childList: true, characterData: true, subtree: true })
        ro.observe(root)
        theme.observe(root, { attributes: true, attributeFilter: ["style", "class"] })
        theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] })
        const unsubscribe = context.store.subscribe(hold)
        context.onOptions(resize)
        dark.addEventListener("change", resize)
        reduced.addEventListener("change", resize)
        window.addEventListener("resize", resize)
        void document.fonts.ready.then(resize)
        fire = (x, y) => {
          ripple = { x: x * width, y: y * height, start: performance.now() }
          draw(performance.now())
          schedule()
        }
        const down = (event: PointerEvent) => {
          if (
            !context.options().interactive ||
            event.button !== 0 ||
            (event.target as Element).closest("button,a,input")
          )
            return
          const rect = root.getBoundingClientRect()
          fire?.((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height)
        }
        const move = (event: PointerEvent) => {
          const options = context.options()
          if (!(options.interactive || options.trail) || reduced.matches || event.pointerType === "touch" || !visible)
            return
          // Map client pixels to canvas pixels so transformed (scaled) roots still track the pointer.
          const rect = root.getBoundingClientRect()
          if (!rect.width || !rect.height) return
          const point = {
            x: ((event.clientX - rect.left) * width) / rect.width,
            y: ((event.clientY - rect.top) * height) / rect.height,
          }
          const from = previousPointer ?? point
          const steps = Math.max(1, Math.ceil(Math.hypot(point.x - from.x, point.y - from.y) / pitch))
          const now = performance.now()
          for (let step = 0; step <= steps; step++) {
            const c = Math.floor((from.x + ((point.x - from.x) * step) / steps) / pitch)
            const r = Math.floor((from.y + ((point.y - from.y) * step) / steps) / pitch)
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                if (Math.abs(dx) + Math.abs(dy) > 1) continue
                if (c + dx >= 0 && c + dx < columns && r + dy >= 0 && r + dy < rows)
                  trail.set((r + dy) * columns + c + dx, now)
              }
            }
          }
          previousPointer = point
          schedule()
        }
        const leave = () => {
          previousPointer = undefined
        }
        root.addEventListener("pointerdown", down)
        root.addEventListener("pointermove", move)
        root.addEventListener("pointerleave", leave)
        resize()
        return () => {
          disposed = true
          fire = undefined
          cancelAnimationFrame(frame)
          stopObserving()
          ro.disconnect()
          theme.disconnect()
          contentObserver.disconnect()
          unsubscribe()
          dark.removeEventListener("change", resize)
          reduced.removeEventListener("change", resize)
          window.removeEventListener("resize", resize)
          root.removeEventListener("pointerdown", down)
          root.removeEventListener("pointermove", move)
          root.removeEventListener("pointerleave", leave)
        }
      },
    }
  },
  agent: { actions: ["pulse", "pause", "play"] },
  slots: (slot) => ({
    root: slot<{}, { paused: boolean }>({
      role: "group",
      state: (state) => ({ paused: state.paused }),
      attrs: (state) => ({ "data-paused": state.paused ? "" : undefined }),
    }),
    canvas: slot({ bind: (el, { api }) => api.mount(el as HTMLCanvasElement) }),
    pulseButton: slot({ press: ({ api }) => api.pulse() }),
    playback: slot({ press: ({ api, store }) => (store.get().paused ? api.play() : api.pause()) }),
  }),
})
