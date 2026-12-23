import { between, clamp, follow, glide, mix } from "./scene"

export type Spot = { x: number; y: number; width: number; height?: number }
type Stop = {
  root: HTMLElement
  area: HTMLElement
  pinned: boolean
  bloom: boolean
  plumb?: "in" | "out" | "both"
  exit?: "left" | "right"
  spot?: Spot
  locate?: () => Spot | undefined
  held?: Spot
  weight: number
  arrive?: (weight: number) => void
}
type StopOptions = Partial<Pick<Stop, "area" | "pinned" | "bloom" | "plumb" | "exit" | "locate" | "arrive">>

const calm = matchMedia("(prefers-reduced-motion: reduce)")
const stops: Stop[] = []
let layer: { touch: (stop: Stop, now: boolean) => void } | undefined

export const travelling = () => !!layer && !calm.matches

export function joinJourney(root: HTMLElement, options: StopOptions = {}) {
  const stop: Stop = { root, area: root, pinned: false, bloom: false, weight: 0, ...options }
  stops.push(stop)
  stops.sort((a, b) => (a.area.compareDocumentPosition(b.area) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
  return {
    move(spot: Spot) {
      stop.spot = spot
      layer?.touch(stop, true)
    },
    nudge() {
      layer?.touch(stop, false)
    },
    weight: () => stop.weight,
    leave() {
      stops.splice(stops.indexOf(stop), 1)
    },
  }
}

const slide = (from: number, to: number, start: number, length: number, at: number) =>
  mix(from, to, glide(clamp((at - start) / length)))

type Lane = "straight" | "left" | "right"
const grain = 160

const titled = (root: HTMLElement, x: number) => {
  const title = root.querySelector("h2")
  if (!title) return false
  const text = document.createRange()
  text.selectNodeContents(title)
  return [...text.getClientRects()].some((line) => x > line.left - 24 && x < line.right + 24)
}

export function startJourney(dot: HTMLElement, thread: SVGPathElement) {
  const events = new AbortController()
  const { signal } = events
  let shown = -1
  let frame = 0
  let last = 0
  let busy = 0
  let drawing = false
  let before = { x: 0, y: 0 }
  let pull = 0
  let heading = 0
  let gutter = 0
  let leg = { at: -1, out: "straight" as Lane, back: "straight" as Lane }
  const xs = new Float64Array(grain + 1)
  const ys = new Float64Array(grain + 1)
  const run = new Float64Array(grain + 1)

  const trace = (from: number, to: number, across: (y: number, t: number) => number) => {
    for (let i = 0; i <= grain; i++) {
      ys[i] = mix(from, to, i / grain)
      xs[i] = across(ys[i]!, i / grain)
      run[i] = i ? run[i - 1]! + Math.hypot(xs[i]! - xs[i - 1]!, ys[i]! - ys[i - 1]!) : 0
    }
  }
  const along = (t: number) => {
    const want = t * run[grain]!
    let low = 0
    let high = grain
    while (high - low > 1) {
      const half = (low + high) >> 1
      if (run[half]! < want) low = half
      else high = half
    }
    const u = clamp((want - run[low]!) / Math.max(0.001, run[high]! - run[low]!))
    return { x: mix(xs[low]!, xs[high]!, u), y: mix(ys[low]!, ys[high]!, u) }
  }
  const depth = (y: number) => {
    const at = clamp((y - ys[0]!) / (ys[grain]! - ys[0]!)) * grain
    const i = Math.min(grain - 1, Math.floor(at))
    return mix(run[i]!, run[i + 1]!, at - i) / run[grain]!
  }
  const chart = () => {
    const view = innerHeight
    const end = document.documentElement.scrollHeight - view
    let previous = -1
    return stops.map(({ area, root, pinned, held, spot }) => {
      const box = area.getBoundingClientRect()
      const low = pinned ? -Infinity : root.getBoundingClientRect().top + ((held ?? spot)?.y ?? 0) - view + 56
      const from = Math.max(previous + 1, Math.min(scrollY + Math.max(box.top - view * 0.22, low), end - 40))
      const to = Math.max(from, box.bottom + scrollY - view * 0.78)
      previous = to
      return [from, to] as const
    })
  }
  const progress = () => {
    const legs = chart()
    let at = 0
    while (at < legs.length - 1 && scrollY >= legs[at + 1]![0]) at++
    const next = legs[at + 1]
    return next ? at + clamp((scrollY - legs[at]![1]) / Math.max(1, next[0] - legs[at]![1])) : at
  }
  const place = (stop: Stop, dt: number): Spot | undefined => {
    const box = stop.root.getBoundingClientRect()
    const want = stop.locate ? stop.locate() : stop.spot
    if (!want) return stop.held && { ...stop.held, x: stop.held.x + box.left, y: stop.held.y + box.top }
    const goal = stop.locate ? { ...want, x: want.x - box.left, y: want.y - box.top } : want
    const held = stop.held
    stop.held =
      stop.locate && held && dt && stop.weight > 0
        ? {
            x: follow(held.x, goal.x, dt, 14),
            y: follow(held.y, goal.y, dt, 14),
            width: follow(held.width, goal.width, dt, 14),
          }
        : goal
    if (stop.locate && Math.hypot(stop.held.x - goal.x, stop.held.y - goal.y) > 0.3) busy = Math.max(busy, last + 50)
    return { ...stop.held, x: stop.held.x + box.left, y: stop.held.y + box.top }
  }
  const draw = (dt: number) => {
    if (!stops.length || drawing) return
    drawing = true
    const target = progress()
    if (shown < 0) shown = target
    shown = clamp(shown, target - 1, target + 1)
    shown = dt ? follow(shown, target, dt, 12) : shown
    const at = Math.min(stops.length - 1, Math.floor(shown))
    const u = shown - at
    stops.forEach((stop, i) => {
      const weight = clamp(1 - Math.abs(shown - i))
      if (weight === stop.weight) return
      stop.weight = weight
      stop.arrive?.(weight)
    })
    const stop = stops[at]!
    const next = u > 0 ? stops[at + 1] : undefined
    const from = place(stop, dt)
    const to = next && place(next, dt)
    const start = from ?? to
    if (!start) {
      dot.hidden = true
      drawing = false
      return
    }
    dot.hidden = false
    const finish = to ?? start
    const bow = Math.sin(Math.PI * u)
    const page = document.documentElement.clientWidth
    const drop = finish.y - start.y
    const margin = Math.min(48, gutter / 2)
    if (!u) leg.at = -1
    else if (leg.at !== at) {
      const inner = (x: number) => Math.min(x, page - x) > page / 4
      const near = (x: number): Lane => (x > page / 2 ? "right" : "left")
      const drops = (plumb: Stop["plumb"], way: "in" | "out") => plumb === way || plumb === "both"
      const out = stop.exit ?? (drops(stop.plumb, "out") && inner(start.x) ? "straight" : near(start.x))
      const back = !inner(finish.x)
        ? near(finish.x)
        : drops(next!.plumb, "in") && !titled(next!.root, finish.x)
          ? "straight"
          : out === "straight"
            ? near(finish.x)
            : out
      leg = { at, out, back }
    }
    if (next && drop > 0) {
      const turn = Math.min(clamp(page / 12, 48, 112), drop / 4)
      const land = Math.min(clamp(page / 24, 32, 56), drop / 4)
      const cross = Math.min(clamp(page / 10, 72, 180), drop / 3)
      const gap = clamp(
        (stop.area.getBoundingClientRect().bottom + next.area.getBoundingClientRect().top) / 2 - cross * 0.8,
        start.y + turn,
        Math.max(start.y + turn, finish.y - land - cross),
      )
      const side = (lane: Lane, x: number) => (lane === "straight" ? x : lane === "left" ? margin : page - margin)
      const out = side(leg.out, start.x)
      const back = next.bloom ? finish.x : side(leg.back, finish.x)
      trace(start.y, finish.y, (y) =>
        y < gap
          ? slide(start.x, out, start.y, turn, y)
          : y < finish.y - land
            ? slide(out, back, gap, cross, y)
            : slide(back, finish.x, finish.y - land, land, y),
      )
    } else if (next) trace(start.y, finish.y, (_, t) => mix(start.x, finish.x, t))
    const most = Math.min(32, margin + 4)
    const slim = Math.min(24, most)
    let k = glide(u)
    if (next && drop > 0) {
      const top = depth(120)
      const seen = clamp(k, top, Math.max(top, depth(innerHeight - 48)))
      k = mix(k, seen, clamp(u * 6) * clamp((1 - u) * 6))
    }
    let { x, y } = next ? along(k) : start
    let width = mix(start.width, finish.width, k)
    let height = mix(start.height ?? start.width, finish.height ?? finish.width, k)
    let alpha = 1
    if (u > 0) {
      width = mix(width, clamp(width, slim, most), Math.min(1, bow * 1.6))
      height = mix(height, clamp(height, slim, most), Math.min(1, bow * 1.6))
    }
    const bloom = stop.bloom ? 1 - between(u, 0, 0.3) : next?.bloom ? between(u, 0.7, 1) : 0
    if (bloom) {
      const light = stop.bloom ? start : finish
      width = height = mix(28, light.width, bloom)
      alpha = (1 - bloom) ** 2
    } else if (stop.bloom || next?.bloom) width = height = Math.min(width, 28)
    const tail = k * glide(between(u, 0.3, 1))
    let line = ""
    if (k - tail > 0.002)
      for (let i = 0; i <= 96; i++) {
        const point = along(mix(tail, k, i / 96))
        line += `${i ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`
      }
    thread.setAttribute("d", line)
    thread.style.opacity = (1 - bloom).toFixed(3)
    const pinned = u > 0 || stop.pinned
    const speed = dt ? Math.hypot(x - before.x, y - before.y) / dt : 0
    pull = u > 0 && dt ? follow(pull, Math.min(0.7, speed / 2600) * bow, dt, 12) : 0
    if (speed > 60) heading = Math.atan2(y - before.y, x - before.x)
    before = { x, y }
    if (!pinned) {
      const frame = dot.parentElement!.getBoundingClientRect()
      x -= frame.left
      y -= frame.top
    }
    dot.dataset.pinned = String(pinned)
    dot.style.width = `${width.toFixed(1)}px`
    dot.style.height = `${height.toFixed(1)}px`
    dot.style.opacity = alpha.toFixed(3)
    const stretch =
      pull > 0.01 && Math.abs(width - height) < 3
        ? ` rotate(${heading.toFixed(3)}rad) scale(${1 + pull}, ${1 / (1 + pull * 0.6)})`
        : ""
    dot.style.transform = `translate(${(x - width / 2).toFixed(1)}px, ${(y - height / 2).toFixed(1)}px)${stretch}`
    drawing = false
    if (shown !== target || pull > 0.01) busy = Math.max(busy, last + 50)
  }
  const tick = (now: number) => {
    frame = 0
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
    last = now
    draw(dt)
    if (now < busy) wake()
    else last = 0
  }
  const wake = () => {
    if (!frame && !calm.matches && !document.hidden) frame = requestAnimationFrame(tick)
  }
  const sync = () => {
    document.documentElement.toggleAttribute("data-journey", !calm.matches)
    if (calm.matches) {
      cancelAnimationFrame(frame)
      frame = 0
    } else wake()
  }
  layer = {
    touch(stop, now) {
      if (calm.matches || (shown >= 0 && Math.abs(stops.indexOf(stop) - shown) >= 1)) return
      if (now && !frame) draw(0)
      else {
        busy = performance.now() + 700
        wake()
      }
    },
  }
  window.addEventListener("scroll", wake, { signal, passive: true })
  window.addEventListener("resize", wake, { signal })
  document.addEventListener("visibilitychange", wake, { signal })
  calm.addEventListener("change", sync, { signal })
  const size = new ResizeObserver(() => {
    const row = dot.parentElement!.querySelector(".home-band-inner")!
    gutter = Number.parseFloat(getComputedStyle(row).paddingInlineStart)
    leg.at = -1
    wake()
  })
  size.observe(document.body)
  sync()
  return () => {
    layer = undefined
    events.abort()
    size.disconnect()
    cancelAnimationFrame(frame)
    document.documentElement.removeAttribute("data-journey")
  }
}
