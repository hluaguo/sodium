import { between, clamp, cruise, follow, mix, scrub } from "./scene"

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
  fresh: number
  arrive?: (weight: number) => void
}
type StopOptions = Partial<Pick<Stop, "area" | "pinned" | "bloom" | "plumb" | "exit" | "locate" | "arrive">>
type Place = { left: number; top: number; travel: number; title: number; from: number; to: number }

const parked = matchMedia("(prefers-reduced-motion: reduce), (max-width: 759px), (pointer: coarse)")
const stops: Stop[] = []
let layer: { touch: (stop: Stop, now: boolean) => void } | undefined

export const travelling = () => !!layer && !parked.matches

export function joinJourney(root: HTMLElement, options: StopOptions = {}) {
  const stop: Stop = { root, area: root, pinned: false, bloom: false, weight: 0, fresh: 0, ...options }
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
    light: () => light(stop),
    leave() {
      stops.splice(stops.indexOf(stop), 1)
    },
  }
}

const light = (stop: Stop) => between(stop.weight, 0.7, 1)
const carried = 22
const grain = 40
const beats = 48
const moments = Array.from({ length: beats + 1 }, (_, i) => {
  let low = 0
  let high = 1
  for (let n = 0; n < 24; n++) {
    const middle = (low + high) / 2
    if (cruise(middle) < i / beats) low = middle
    else high = middle
  }
  return (low + high) / 2
})

const titled = (root: HTMLElement, x: number) => {
  const title = root.querySelector("h2")
  if (!title) return false
  const text = document.createRange()
  text.selectNodeContents(title)
  return [...text.getClientRects()].some((line) => x > line.left - 24 && x < line.right + 24)
}

function route(knots: readonly (readonly [x: number, y: number])[]) {
  const xs = [knots[0]![0]]
  const ys = [knots[0]![1]]
  const run = [0]
  let line = `M${xs[0]!.toFixed(1)} ${ys[0]!.toFixed(1)}`
  knots.slice(1).forEach(([x, y], i) => {
    const [px, py] = knots[i]!
    const half = (py + y) / 2
    line += `C${px.toFixed(1)} ${half.toFixed(1)} ${x.toFixed(1)} ${half.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`
    for (let n = 1; n <= grain; n++) {
      const t = n / grain
      const bend = t * t * (3 - 2 * t)
      const at = [mix(px, x, bend), py + (y - py) * (1.5 * t * (1 - t) + t ** 3)] as const
      run.push(run.at(-1)! + Math.hypot(at[0] - xs.at(-1)!, at[1] - ys.at(-1)!))
      xs.push(at[0])
      ys.push(at[1])
    }
  })
  const length = Math.max(0.001, run.at(-1)!)
  const seek = (list: number[], want: number) => {
    let low = 0
    let high = list.length - 1
    while (high - low > 1) {
      const middle = (low + high) >> 1
      if (list[middle]! < want) low = middle
      else high = middle
    }
    return [low, clamp((want - list[low]!) / Math.max(0.001, list[high]! - list[low]!))] as const
  }
  return {
    line,
    length,
    along: (k: number) => {
      const [i, u] = seek(run, k * length)
      return { x: mix(xs[i]!, xs[i + 1]!, u), y: mix(ys[i]!, ys[i + 1]!, u) }
    },
    depth: (y: number) => {
      const [i, u] = seek(ys, y)
      return mix(run[i]!, run[i + 1]!, u) / length
    },
  }
}

function pace(depth: (y: number) => number, from: number, to: number, view: number) {
  const steps = Float64Array.from(moments, (_, i) => i / beats)
  const least = moments.map((u) => depth(mix(from, to, u) + 110))
  const most = moments.map((u) => depth(mix(from, to, u) + view - 60))
  for (let pass = 0; pass < 120; pass++)
    for (let i = 1; i < beats; i++)
      steps[i] = clamp(mix(steps[i]!, (steps[i - 1]! + steps[i + 1]!) / 2, 1.8), least[i]!, most[i]!)
  return (u: number) => {
    const at = cruise(u) * beats
    const i = Math.min(beats - 1, Math.floor(at))
    return mix(steps[i]!, steps[i + 1]!, at - i)
  }
}

export function startJourney(dot: HTMLElement, thread: SVGPathElement) {
  const home = dot.parentElement!
  const events = new AbortController()
  const { signal } = events
  let shown = -1
  let frame = 0
  let last = 0
  let clock = 0
  let busy = 0
  let drawing = false
  let stale = true
  let origin = 0
  let gutter = 0
  let view = 0
  let page = 0
  let places: Place[] = []
  let leg:
    | {
        at: number
        first: Spot
        final: Spot
        ends: number[]
        out?: number
        back?: number
        path: ReturnType<typeof route>
        pace: (u: number) => number
      }
    | undefined

  const refresh = (stop: Stop) => {
    const spot = stop.locate!()
    if (!spot) return
    const box = stop.root.getBoundingClientRect()
    stop.spot = { ...spot, x: spot.x - box.left, y: spot.y - box.top }
  }
  const measure = () => {
    stale = false
    view = innerHeight
    page = document.documentElement.clientWidth
    const frame = home.getBoundingClientRect()
    origin = frame.top + scrollY
    gutter = Number.parseFloat(getComputedStyle(home.querySelector(".home-band-inner")!).paddingInlineStart)
    const end = document.documentElement.scrollHeight - view - origin
    places = stops.map((stop) => {
      if (stop.locate) refresh(stop)
      const area = stop.area.getBoundingClientRect()
      const root = stop.root.getBoundingClientRect()
      const top = area.top - frame.top
      const bottom = area.bottom - frame.top
      const left = root.left - frame.left
      const heading = stop.area.querySelector("h2")?.getBoundingClientRect()
      const title = heading ? heading.bottom - frame.top : top
      if (stop.pinned) {
        const travel = Math.max(0, area.height - root.height)
        return { left, top, travel, title, from: top - view * 0.08, to: top + travel + view * 0.08 }
      }
      const y = root.top - frame.top
      const mark = y + (stop.spot?.y ?? root.height / 2)
      const from = Math.min(end - 20, Math.max(mark - view * 0.9, Math.min(mark - view * 0.45, top - view * 0.1)))
      const to = Math.max(from + view * 0.15, view * 0.1, Math.min(mark - view * 0.25, bottom - view * 0.8))
      return { left, top: y, travel: 0, title, from, to }
    })
    for (let i = places.length - 2; i >= 0; i--) {
      const place = places[i]!
      if (!stops[i]!.pinned) place.to = Math.max(place.from, Math.min(place.to, places[i + 1]!.from - view * 0.5))
      places[i + 1]!.from = Math.max(places[i + 1]!.from, place.to + 1)
      places[i + 1]!.to = Math.max(places[i + 1]!.to, places[i + 1]!.from)
    }
  }
  const settle = (stop: Stop, place: Place, scroll: number, dt: number) => {
    if (stop.locate && (!stop.spot || clock < stop.fresh)) refresh(stop)
    const goal = stop.spot
    if (!goal) return
    const held = stop.held
    stop.held =
      stop.locate && held && dt && stop.weight > 0
        ? {
            x: follow(held.x, goal.x, dt, 9),
            y: follow(held.y, goal.y, dt, 9),
            width: follow(held.width, goal.width, dt, 9),
          }
        : goal
    if (Math.hypot(stop.held.x - goal.x, stop.held.y - goal.y) > 0.3) busy = Math.max(busy, clock + 50)
    const slide = clamp(scroll - place.top, 0, place.travel)
    return { ...stop.held, x: place.left + stop.held.x, y: place.top + slide + stop.held.y }
  }
  const lean = (from: Spot, to: Spot, u: number) => ({ ...to, x: mix(from.x, to.x, u), y: mix(from.y, to.y, u) })
  const plan = (at: number, u: number, live: Spot, goal: Spot) => {
    const stop = stops[at]!
    const next = stops[at + 1]!
    const same = leg?.at === at ? leg : undefined
    const first = same?.first ?? live
    const final = same?.final ?? goal
    const start = lean(live, first, between(u, 0, 0.25))
    const finish = lean(final, goal, between(u, 0.5, 1))
    const ends = [start.x, start.y, finish.x, finish.y]
    if (same && ends.every((value, i) => Math.abs(value - same.ends[i]!) < 0.5)) return same
    const margin = Math.max(Math.min(48, gutter / 2), gutter - 56)
    const edge = (x: number) => clamp(Math.min(x, page - x), Math.min(24, margin), margin)
    const near = (x: number) => (x > page / 2 ? page - edge(x) : edge(x))
    const inner = (x: number) => Math.min(x, page - x) > page / 4
    const drops = (plumb: Stop["plumb"], way: "in" | "out") => plumb === way || plumb === "both"
    let out = same?.out
    let back = same?.back
    if (!same) {
      if (stop.exit) out = stop.exit === "left" ? margin : page - margin
      else if (!drops(stop.plumb, "out") || !inner(start.x))
        out = near(inner(start.x) && !inner(finish.x) ? finish.x : start.x)
      if (!next.bloom && !(inner(finish.x) && drops(next.plumb, "in") && !titled(next.root, finish.x)))
        back = inner(finish.x)
          ? (out ?? near(finish.x))
          : out !== undefined && out > page / 2 === finish.x > page / 2
            ? out
            : near(finish.x)
    }
    const drop = finish.y - start.y
    const lane = out ?? start.x
    const home = back ?? finish.x
    const from = places[at]!.to
    const to = places[at + 1]!.from
    let path: ReturnType<typeof route>
    if (drop > 0) {
      const turn = Math.min(Math.max(48, Math.abs(lane - start.x) * 0.4), drop / 4)
      const land = Math.min(
        Math.max(32, Math.min(Math.abs(finish.x - home) * 0.4, finish.y - places[at + 1]!.title - 24)),
        drop / 4,
      )
      const cross = Math.min(clamp(page / 10, 72, 180), drop / 3)
      const foot = places[at]!.top + places[at]!.travel + stop.root.offsetHeight
      const gap = clamp(
        (foot + places[at + 1]!.top) / 2 - cross * (next.bloom ? 0.3 : 0.8),
        start.y + turn,
        Math.max(start.y + turn, finish.y - land - cross),
      )
      path = route([
        [start.x, start.y],
        [lane, start.y + turn],
        [lane, gap],
        [home, gap + cross],
        [home, finish.y - land],
        [finish.x, finish.y],
      ])
    } else
      path = route([
        [start.x, start.y],
        [finish.x, finish.y],
      ])
    leg = { at, first, final, ends, out, back, path, pace: drop > 0 ? pace(path.depth, from, to, view) : cruise }
    thread.setAttribute("d", path.line)
    return leg
  }
  const draw = (dt: number) => {
    if (!stops.length || drawing) return
    drawing = true
    if (stale || places.length !== stops.length) measure()
    const scroll = scrollY - origin
    let near = 0
    while (near < places.length - 1 && scroll >= places[near + 1]!.from) near++
    const ahead = places[near + 1]
    const target = ahead ? near + clamp((scroll - places[near]!.to) / (ahead.from - places[near]!.to)) : near
    if (shown < 0) shown = target
    shown = clamp(shown, target - 1, target + 1)
    if (dt) shown = follow(shown, target, dt, scrub)
    const at = Math.min(stops.length - 1, Math.floor(shown))
    const u = shown - at
    stops.forEach((stop, i) => {
      const weight = clamp(1 - Math.abs(shown - i))
      if (weight === stop.weight) return
      if (!stop.weight) stop.fresh = clock + 700
      stop.weight = weight
      stop.arrive?.(weight)
    })
    const stop = stops[at]!
    const place = places[at]!
    const next = u > 0 ? stops[at + 1] : undefined
    const from = settle(stop, place, scroll, dt)
    const to = next && settle(next, places[at + 1]!, scroll, dt)
    const start = from ?? to
    dot.hidden = !start
    if (!start) {
      thread.style.opacity = "0"
      drawing = false
      return
    }
    const finish = to ?? start
    let { x, y } = start
    let width = start.width
    let height = start.height ?? start.width
    if (next && from && to) {
      const { path, pace } = plan(at, u, start, finish)
      const k = pace(u)
      ;({ x, y } = path.along(k))
      const first = between(u, 0, 0.15)
      const final = between(u, 0.85, 1)
      width = mix(mix(stop.bloom ? carried : width, carried, first), next.bloom ? carried : finish.width, final)
      height = mix(
        mix(stop.bloom ? carried : height, carried, first),
        next.bloom ? carried : (finish.height ?? finish.width),
        final,
      )
      thread.style.strokeDasharray = `${(k * path.length).toFixed(1)} ${Math.ceil(path.length + 9)}`
      thread.style.opacity = Math.min(between(u, 0, 0.05), 1 - between(u, 0.7, 0.95)).toFixed(3)
    } else thread.style.opacity = "0"
    const bloom = stop.bloom ? light(stop) : next?.bloom ? light(next) : 0
    if (bloom) width = height = mix(carried, (stop.bloom ? start : finish).width, bloom)
    const host = u > 0.5 ? places[at + 1]! : place
    const slide = scroll - host.top
    const stuck = host.travel > 0 && slide >= 0 && slide <= host.travel
    if (stuck) y -= scroll
    dot.dataset.pinned = String(stuck)
    dot.style.width = `${width.toFixed(1)}px`
    dot.style.height = `${height.toFixed(1)}px`
    dot.style.opacity = ((1 - bloom) ** 2).toFixed(3)
    dot.style.transform = `translate(${(x - width / 2).toFixed(1)}px, ${(y - height / 2).toFixed(1)}px)`
    drawing = false
    if (shown !== target) busy = Math.max(busy, clock + 50)
  }
  const tick = (now: number) => {
    frame = 0
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
    last = clock = now
    draw(dt)
    if (now < busy) wake()
    else last = 0
  }
  const wake = () => {
    if (!frame && !parked.matches && !document.hidden) frame = requestAnimationFrame(tick)
  }
  const refit = () => {
    stale = true
    leg = undefined
    wake()
  }
  const sync = () => {
    document.documentElement.toggleAttribute("data-journey", !parked.matches)
    if (parked.matches) {
      cancelAnimationFrame(frame)
      frame = 0
      last = 0
      shown = -1
      dot.hidden = true
      thread.style.opacity = "0"
    } else refit()
    for (const stop of stops) stop.arrive?.(stop.weight)
  }
  layer = {
    touch(stop, now) {
      if (parked.matches) return
      if (!now) stop.fresh = performance.now() + 700
      if (shown >= 0 && Math.abs(stops.indexOf(stop) - shown) >= 1) return
      if (now && !frame) draw(0)
      else {
        if (!now) busy = Math.max(busy, stop.fresh)
        wake()
      }
    },
  }
  window.addEventListener("scroll", wake, { signal, passive: true })
  window.addEventListener("resize", refit, { signal })
  document.addEventListener("visibilitychange", wake, { signal })
  parked.addEventListener("change", sync, { signal })
  const size = new ResizeObserver(refit)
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
