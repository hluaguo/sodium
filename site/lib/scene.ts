import { clamp, mix } from "../../frames/kit/shared/frame"

export { clamp, mix }
export const between = (t: number, from: number, to: number) => clamp((t - from) / (to - from))
export const glide = (u: number) => (u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2)
const ramp = 0.2
export const cruise = (u: number) => {
  const top = 1 / (1 - ramp)
  if (u < ramp) return (top * u * u) / (2 * ramp)
  if (u > 1 - ramp) return 1 - (top * (1 - u) ** 2) / (2 * ramp)
  return top * (u - ramp / 2)
}
export const scrub = 20
export function scrollScript<Name extends string>(beats: Record<Name, number>) {
  const names = Object.keys(beats) as Name[]
  const screens = names.reduce((sum, name) => sum + beats[name], 0)
  let from = 0
  const at = {} as Record<Name, readonly [from: number, to: number]>
  for (const name of names) {
    const to = from + beats[name] / screens
    at[name] = [from, to]
    from = to
  }
  return { at, screens }
}
export const settle = (u: number) => 1 - (1 - u) ** 4
export const spring = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.exp(-6.5 * u) * Math.cos(10 * u))
export const follow = (from: number, to: number, dt: number, rate: number) =>
  Math.abs(to - from) < 0.0004 ? to : mix(from, to, 1 - Math.exp(-dt * rate))

export type Scene = {
  width: number
  height: number
  time: number
  x: number
  y: number
  over: boolean
  still: boolean
  scroll: number
}
export type SceneOptions = {
  draw: (scene: Scene, dt: number) => boolean | void
  resize?: (scene: Scene) => void
  near?: () => void
  track?: HTMLElement
}

export function createScene(root: HTMLElement, options: SceneOptions) {
  const events = new AbortController()
  const { signal } = events
  const motion = matchMedia("(prefers-reduced-motion: reduce)")
  const dark = matchMedia("(prefers-color-scheme: dark)")
  const scene: Scene = {
    width: 0,
    height: 0,
    time: 0,
    x: 0,
    y: 0,
    over: false,
    still: motion.matches,
    scroll: 0,
  }
  let visible = false
  let frame = 0
  let last = 0
  const measureScroll = () => {
    if (!options.track) return
    const track = options.track.getBoundingClientRect()
    const travel = track.height - scene.height
    scene.scroll = travel > 1 ? clamp((root.getBoundingClientRect().top - track.top) / travel) : 0
  }
  const tick = (now: number) => {
    frame = 0
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
    last = now
    scene.time += dt
    if (options.draw(scene, dt) !== false) wake()
    else last = 0
  }
  const wake = () => {
    if (!scene.width) return
    if (scene.still) options.draw(scene, 0)
    else if (visible && !document.hidden && !frame) frame = requestAnimationFrame(tick)
  }
  const rest = () => {
    cancelAnimationFrame(frame)
    frame = 0
    last = 0
  }
  const fit = () => {
    scene.width = root.clientWidth
    scene.height = root.clientHeight
    if (!scene.width || !scene.height) return
    options.resize?.(scene)
    measureScroll()
    options.draw(scene, 0)
    wake()
  }
  const point = (event: PointerEvent) => {
    if (event.pointerType === "touch") return
    const box = root.getBoundingClientRect()
    scene.x = event.clientX - box.left
    scene.y = event.clientY - box.top
    scene.over = true
    wake()
  }
  const size = new ResizeObserver(fit)
  size.observe(root)
  const view = new IntersectionObserver((entries) => {
    visible = entries.at(-1)!.isIntersecting
    if (visible) {
      measureScroll()
      wake()
    } else rest()
  })
  view.observe(root)
  const approach = new IntersectionObserver(
    (entries) => {
      if (!entries.at(-1)!.isIntersecting) return
      approach.disconnect()
      options.near?.()
    },
    { rootMargin: "100% 0px" },
  )
  approach.observe(options.track ?? root)
  const theme = new MutationObserver(fit)
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] })
  root.addEventListener("pointermove", point, { signal, passive: true })
  root.addEventListener(
    "pointerleave",
    () => {
      scene.over = false
      wake()
    },
    { signal },
  )
  if (options.track)
    window.addEventListener(
      "scroll",
      () => {
        if (!visible) return
        measureScroll()
        wake()
      },
      { signal, passive: true },
    )
  document.addEventListener("visibilitychange", () => (document.hidden ? rest() : wake()), { signal })
  dark.addEventListener("change", fit, { signal })
  motion.addEventListener(
    "change",
    () => {
      scene.still = motion.matches
      rest()
      fit()
    },
    { signal },
  )
  void document.fonts.ready.then(() => {
    if (!signal.aborted) fit()
  })
  return {
    scene,
    wake,
    refit: fit,
    dispose() {
      events.abort()
      rest()
      size.disconnect()
      view.disconnect()
      approach.disconnect()
      theme.disconnect()
    },
  }
}

export function fitCanvas(canvas: HTMLCanvasElement, width: number, height: number, limit = 2) {
  const ratio = Math.min(limit, window.devicePixelRatio || 1)
  const w = Math.round(width * ratio)
  const h = Math.round(height * ratio)
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  const pen = canvas.getContext("2d")!
  pen.setTransform(w / width, 0, 0, h / height, 0, 0)
  return pen
}

export function tokens<Name extends string>(root: HTMLElement, names: readonly Name[]) {
  const probe = document.createElement("i")
  probe.hidden = true
  root.append(probe)
  const read = (name: Name) => {
    probe.style.color = `var(${name})`
    return getComputedStyle(probe).color
  }
  const result = Object.fromEntries(names.map((name) => [name, read(name)])) as Record<Name, string>
  probe.remove()
  return result
}

export function layer(width: number, height: number) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  return canvas
}

export function coverInto(
  pen: CanvasRenderingContext2D,
  picture: CanvasImageSource & { width: number | SVGAnimatedLength; height: number | SVGAnimatedLength },
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const w = Number(picture.width)
  const h = Number(picture.height)
  const scale = Math.max(width / w, height / h)
  const sw = width / scale
  const sh = height / scale
  pen.drawImage(picture, (w - sw) / 2, (h - sh) / 2, sw, sh, x, y, width, height)
}
