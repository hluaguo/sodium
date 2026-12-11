import { createChange, definePrimitive } from "@ui-sdk/core"
import { observeMotion } from "./sodium-ambient-motion"

export type FlickerGridOptions = {
  text?: string
  mask?: (x: number, y: number) => number
  cellSize?: number
  gap?: number
  interactive?: boolean
  trail?: boolean
  paused?: boolean
  defaultPaused?: boolean
  onPausedChange?: (paused: boolean) => void
}

function milliseconds(value: string) {
  return parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000)
}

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
        const raster = canvas.ownerDocument.createElement("canvas")
        const resting = raster.getContext("2d")
        if (!resting) return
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
        const tier = (i: number) =>
          artworkActive && artwork[i]! > 0
            ? Math.min(1, artwork[i]! * artworkStrength * (0.84 + random() * 0.16))
            : lit[i] === 1
              ? Math.min(1, (0.82 + Math.floor(random() * 3) * 0.09) * wordStrength)
              : lit[i] === 2
                ? 0.03
                : Math.min(1, [0.06, 0.13, 0.22][Math.floor(random() * 3)]! * fieldStrength)
        const drawCell = (i: number) => {
          const x = (i % columns) * pitch,
            y = Math.floor(i / columns) * pitch
          resting.clearRect(x, y, size, size)
          resting.globalAlpha = protectedCells[i] ? Math.min(tiers[i]!, 0.15) : tiers[i]!
          resting.fillStyle = lit[i] === 1 || (artworkActive && artwork[i]! > 0) ? ink : color
          resting.fillRect(x, y, size, size)
        }
        const draw = (now: number) => {
          ctx.globalAlpha = 1
          ctx.clearRect(0, 0, width, height)
          if (raster.width && raster.height) ctx.drawImage(raster, 0, 0, width, height)
          const progress = ripple ? Math.min(1, (now - ripple.start) / duration) : 1
          const boosts = new Map<number, number>()
          const boost = (i: number, alpha: number) => {
            if (alpha > 0) boosts.set(i, Math.max(alpha, boosts.get(i) ?? 0))
          }
          if (ripple && progress < 1) {
            const pulse = ripple
            const half = (pitch * rippleWidth) / 2
            const fade = Math.min(1, (1 - progress) * 4)
            const span = Math.min(width, height)
            const center = width / 2 - span / 2 + progress * span
            const radius =
              progress * Math.hypot(Math.max(pulse.x, width - pulse.x), Math.max(pulse.y, height - pulse.y))
            const columnsIn = (row: number, left: number, right: number, alpha: (x: number) => number) => {
              for (
                let c = Math.max(0, Math.ceil(left / pitch));
                c <= Math.min(columns - 1, Math.floor(right / pitch));
                c++
              )
                boost(row * columns + c, alpha(c * pitch))
            }
            for (let row = 0; row < rows; row++) {
              const dy = row * pitch - pulse.y
              if (reduced.matches) {
                if (Math.abs(dy) <= pitch * 2)
                  columnsIn(row, pulse.x - pitch * 2, pulse.x + pitch * 2, (x) =>
                    Math.hypot(x - pulse.x, dy) <= pitch * 2 ? 0.12 * (1 - progress) : 0,
                  )
              } else if (artworkActive) {
                columnsIn(
                  row,
                  center - half,
                  center + half,
                  (x) => rippleStrength * Math.max(0, 1 - Math.abs(x - center) / half) * fade,
                )
              } else if (Math.abs(dy) <= radius + half) {
                const outer = Math.sqrt((radius + half) ** 2 - dy ** 2)
                const inner = Math.sqrt(Math.max(0, Math.max(0, radius - half) ** 2 - dy ** 2))
                const alpha = (x: number) =>
                  rippleStrength * Math.max(0, 1 - Math.abs(Math.hypot(x - pulse.x, dy) - radius) / half) * fade
                columnsIn(row, pulse.x - outer, pulse.x - inner, alpha)
                columnsIn(row, pulse.x + inner, pulse.x + outer, alpha)
              }
            }
          }
          for (const [i, start] of trail) {
            if (now - start >= trailDuration) trail.delete(i)
            else boost(i, trailStrength * (1 - (now - start) / trailDuration))
          }
          ctx.fillStyle = ink
          for (const [i, value] of boosts) {
            let alpha = value
            if (artworkActive) alpha *= Math.min(1, artwork[i]! * 1.8)
            if (lit[i] === 2) alpha *= 0.25
            if (protectedCells[i]) alpha *= 0.12
            ctx.globalAlpha = Math.min(1, alpha)
            ctx.fillRect((i % columns) * pitch, Math.floor(i / columns) * pitch, size, size)
          }
          if (progress === 1) ripple = undefined
          ctx.globalAlpha = 1
        }
        const running = () =>
          visible && ((!reduced.matches && !context.store.get().paused) || !!ripple || trail.size > 0)
        const schedule = () => {
          if (!frame && running() && !disposed) frame = requestAnimationFrame(tick)
        }
        function tick(now: number) {
          frame = 0
          if (!running()) return
          if (!reduced.matches && !context.store.get().paused && now - lastTick >= flickerRate) {
            lastTick = now
            for (let n = 0; n < Math.ceil(tiers.length * 0.03); n++) {
              const i = Math.floor(random() * tiers.length)
              tiers[i] = tier(i)
              drawCell(i)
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
          raster.width = canvas.width
          raster.height = canvas.height
          resting.setTransform(dpr, 0, 0, dpr, 0, 0)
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
          duration = reduced.matches ? 150 : milliseconds(style.getPropertyValue("--sd-duration-scene")) * 2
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
          for (let i = 0; i < tiers.length; i++) {
            tiers[i] = tier(i)
            drawCell(i)
          }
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
          if (!visible) return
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
