export type ScrollSceneTone = "solid" | "tint" | "wash" | "surface" | "line" | "faint" | "dash" | "knockout"

export type ScrollSceneShape =
  | { type: "rect"; x: number; y: number; width: number; height: number; radius?: number; tone: ScrollSceneTone }
  | { type: "circle"; cx: number; cy: number; r: number; tone: ScrollSceneTone }
  | { type: "line"; x1: number; y1: number; x2: number; y2: number; tone: ScrollSceneTone }
  | { type: "path"; d: string; tone: ScrollSceneTone }

export type ScrollScenePlane = {
  depth: number
  shapes: ScrollSceneShape[]
}

export type ScrollSceneArtwork = {
  viewBox: string
  planes: ScrollScenePlane[]
}

export type ScrollSceneMeta = {
  label: string
  value: string
}

export type ScrollSceneStepBase = {
  id: string
  title: string
  body?: string
  meta?: ScrollSceneMeta[]
  artwork?: ScrollSceneArtwork
}

export type ScrollSceneDepth = "layered" | "flat"

export type ScrollSceneChangeReason = "scroll" | "navigation"

export type ScrollSceneChangeDetails = {
  reason: ScrollSceneChangeReason
}

export function clampSceneIndex(index: number, count: number): number {
  if (count <= 0) return 0
  return Math.min(Math.max(Math.trunc(index), 0), count - 1)
}

export function resolveSceneIndex(steps: readonly { id: string }[], id: string | undefined): number {
  if (!steps.length || !id) return 0
  const index = steps.findIndex((step) => step.id === id)
  return index >= 0 ? index : 0
}

export function formatSceneCounter(index: number, total: number): string {
  if (total <= 0) return "00 / 00"
  return `${formatSceneNumber(index, total)} / ${String(total).padStart(Math.max(2, String(total).length), "0")}`
}

export function formatSceneNumber(index: number, total: number): string {
  const width = Math.max(2, String(Math.max(total, 1)).length)
  return String(clampSceneIndex(index, Math.max(total, 1)) + 1).padStart(width, "0")
}

export function sceneState(index: number, active: number): "before" | "active" | "after" {
  return index === active ? "active" : index < active ? "before" : "after"
}

export const SCENE_PROGRESS_TIMELINE = "--sd-scene-progress"

export function sceneTimelineName(index: number): string {
  return `--sd-scene-${index}`
}

export function sceneTimelineScope(count: number): string {
  const names = [SCENE_PROGRESS_TIMELINE]
  for (let index = 0; index < count; index++) names.push(sceneTimelineName(index))
  return names.join(", ")
}

export type SceneStepBox = { top: number; height: number }

export function findActiveSceneIndex(
  boxes: readonly SceneStepBox[],
  scrollTop: number,
  maxScroll: number,
  line: number,
): number {
  if (!boxes.length) return 0
  if (scrollTop <= 1) return 0
  if (scrollTop >= maxScroll - 1) return boxes.length - 1
  const y = scrollTop + line
  let best = 0
  let bestDistance = Infinity
  for (let index = 0; index < boxes.length; index++) {
    const box = boxes[index]!
    if (y >= box.top && y < box.top + box.height) return index
    const distance = Math.min(Math.abs(y - box.top), Math.abs(y - (box.top + box.height)))
    if (distance < bestDistance) {
      bestDistance = distance
      best = index
    }
  }
  return best
}

export function sceneScrollTarget(box: SceneStepBox, line: number, maxScroll: number): number {
  const target = box.top + box.height / 2 - line
  return Math.round(Math.min(Math.max(target, 0), Math.max(maxScroll, 0)))
}

const VIEW_W = 400
const VIEW_H = 300
const VIEW_BOX = `0 0 ${VIEW_W} ${VIEW_H}`
const CX = VIEW_W / 2
const CY = VIEW_H / 2

function sequence(seed: number) {
  let state = (Math.trunc(seed) || 1) >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

function spread(count: number, from = -1, to = 1): number[] {
  if (count <= 1) return [0]
  return Array.from({ length: count }, (_, index) => round(from + ((to - from) * index) / (count - 1)))
}

function round(value: number, digits = 2): number {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

function clampCount(value: number | undefined, fallback: number, min: number, max: number): number {
  return Math.min(Math.max(Math.trunc(value ?? fallback), min), max)
}

function stack(options: { sheets?: number } = {}): ScrollSceneArtwork {
  const count = clampCount(options.sheets, 4, 2, 6)
  const depths = spread(count, -0.9, 0.9)
  const width = 208
  const height = 136
  const offset = 20
  const x = CX - width / 2
  const y = CY - height / 2
  const tones: ScrollSceneTone[] = ["dash", "faint", "line", "line", "line", "line"]
  const planes: ScrollScenePlane[] = depths.map((depth, index) => {
    const front = index === count - 1
    const displacement = (index - (count - 1) / 2) * offset
    const sheetX = x - displacement
    const sheetY = y + displacement
    return {
      depth,
      shapes: front
        ? [
            { type: "rect", x: sheetX, y: sheetY, width, height, radius: 16, tone: "solid" },
            { type: "line", x1: sheetX + 24, y1: sheetY + 36, x2: sheetX + 120, y2: sheetY + 36, tone: "knockout" },
            { type: "line", x1: sheetX + 24, y1: sheetY + 56, x2: sheetX + 88, y2: sheetY + 56, tone: "knockout" },
            { type: "circle", cx: sheetX + width - 36, cy: sheetY + height - 36, r: 12, tone: "knockout" },
          ]
        : [{ type: "rect", x: sheetX, y: sheetY, width, height, radius: 16, tone: tones[index] ?? "wash" }],
    }
  })
  return { viewBox: VIEW_BOX, planes }
}

function orbit(options: { rings?: number } = {}): ScrollSceneArtwork {
  const count = clampCount(options.rings, 4, 2, 5)
  const depths = spread(count + 1, -1, 1)
  const maxR = 128
  const step = (maxR - 32) / Math.max(count - 1, 1)
  const planes: ScrollScenePlane[] = []
  for (let index = 0; index < count; index++) {
    const r = round(maxR - step * index)
    const angle = (index * 2.1 + 0.6) % (Math.PI * 2)
    planes.push({
      depth: depths[index]!,
      shapes: [
        { type: "circle", cx: CX, cy: CY, r, tone: index === 0 ? "dash" : index === count - 1 ? "line" : "faint" },
        {
          type: "circle",
          cx: round(CX + Math.cos(angle) * r),
          cy: round(CY + Math.sin(angle) * r),
          r: 6,
          tone: index === 0 ? "tint" : "solid",
        },
      ],
    })
  }
  planes.push({
    depth: depths[count]!,
    shapes: [
      { type: "circle", cx: CX, cy: CY, r: 20, tone: "solid" },
      { type: "line", x1: CX - 8, y1: CY, x2: CX + 8, y2: CY, tone: "knockout" },
    ],
  })
  return { viewBox: VIEW_BOX, planes }
}

function lattice(options: { rows?: number; columns?: number; seed?: number } = {}): ScrollSceneArtwork {
  const rows = clampCount(options.rows, 3, 1, 4)
  const columns = clampCount(options.columns, 6, 3, 8)
  const random = sequence(options.seed ?? 7)
  const depths = spread(rows, -0.8, 0.8)
  const gap = 12
  const barW = Math.floor((252 - gap * (columns - 1)) / columns)
  const left = CX - (barW * columns + gap * (columns - 1)) / 2 - (rows - 1) * 4
  const base = 236
  const heights = Array.from({ length: columns }, () => 4 * Math.round((44 + random() * 48) / 4))
  const planes: ScrollScenePlane[] = [
    {
      depth: -1,
      shapes: [
        { type: "line", x1: 48, y1: base, x2: 352, y2: base, tone: "faint" },
        { type: "line", x1: 48, y1: 164, x2: 352, y2: 164, tone: "dash" },
        { type: "line", x1: 48, y1: 92, x2: 352, y2: 92, tone: "dash" },
      ],
    },
  ]
  for (let row = 0; row < rows; row++) {
    const shapes: ScrollSceneShape[] = []
    const front = row === rows - 1
    for (let column = 0; column < columns; column++) {
      const height = heights[column]!
      shapes.push({
        type: "rect",
        x: left + column * (barW + gap) + (rows - 1 - row) * 8,
        y: base - height - (rows - 1 - row) * 32,
        width: barW,
        height,
        radius: 6,
        tone: front ? (column % 3 === 1 ? "solid" : "surface") : row === 0 ? "faint" : "line",
      })
    }
    planes.push({ depth: depths[row]!, shapes })
  }
  return { viewBox: VIEW_BOX, planes }
}

function contour(options: { lines?: number; seed?: number } = {}): ScrollSceneArtwork {
  const count = clampCount(options.lines, 6, 3, 8)
  const random = sequence(options.seed ?? 3)
  const depths = spread(count, -1, 1)
  const planes: ScrollScenePlane[] = []
  for (let index = 0; index < count; index++) {
    const y = 92 + index * (120 / Math.max(count - 1, 1))
    const amplitude = 12 + random() * 20
    const phase = random() * Math.PI * 2
    const points: string[] = []
    for (let x = 40; x <= 360; x += 8) {
      const t = (x - 40) / 320
      const envelope = Math.sin(t * Math.PI)
      const dy = Math.sin(t * Math.PI * 2.4 + phase) * amplitude * envelope
      points.push(`${x === 40 ? "M" : "L"}${x} ${round(y + dy, 1)}`)
    }
    const tone: ScrollSceneTone = index === count - 1 ? "line" : index === 0 ? "dash" : "faint"
    const shapes: ScrollSceneShape[] = [{ type: "path", d: points.join(" "), tone }]
    if (index === count - 1) shapes.push({ type: "circle", cx: 200, cy: round(y, 1), r: 6, tone: "solid" })
    planes.push({ depth: depths[index]!, shapes })
  }
  return { viewBox: VIEW_BOX, planes }
}

function aperture(options: { frames?: number } = {}): ScrollSceneArtwork {
  const count = clampCount(options.frames, 5, 3, 7)
  const depths = spread(count + 1, 1, -1)
  const planes: ScrollScenePlane[] = []
  for (let index = 0; index < count; index++) {
    const width = 288 - index * (208 / count)
    const height = 208 - index * (152 / count)
    planes.push({
      depth: depths[index]!,
      shapes: [
        {
          type: "rect",
          x: round(CX - width / 2),
          y: round(CY - height / 2),
          width: round(width),
          height: round(height),
          radius: Math.max(8, 24 - index * 4),
          tone: index === 0 ? "faint" : "line",
        },
      ],
    })
  }
  planes.push({
    depth: depths[count]!,
    shapes: [{ type: "rect", x: CX - 28, y: CY - 20, width: 56, height: 40, radius: 8, tone: "solid" }],
  })
  planes.reverse()
  return { viewBox: VIEW_BOX, planes }
}

export const scrollSceneArtwork = { stack, orbit, lattice, contour, aperture }

export type ScrollSceneArtworkKind = keyof typeof scrollSceneArtwork

export function orderedScenePlanes(artwork: ScrollSceneArtwork | undefined): ScrollScenePlane[] {
  if (!artwork) return []
  return artwork.planes.toSorted((a, b) => a.depth - b.depth)
}

export type ScrollSceneTracker = {
  goTo(index: number, smooth?: boolean): void
  sync(): void
  destroy(): void
}

export function trackScrollScene(
  scroller: HTMLElement,
  stage: HTMLElement,
  onActiveChange: (index: number, reason: ScrollSceneChangeReason) => void,
  initial = 0,
): ScrollSceneTracker {
  let active = initial
  let pending: number | undefined
  let frame = 0

  const steps = () => [...scroller.querySelectorAll<HTMLElement>("[data-sd-scene-step]")]
  const line = () => {
    const stacked = stage.offsetWidth >= scroller.clientWidth - 1
    const top = stacked ? stage.offsetHeight : 0
    return (top + scroller.clientHeight) / 2
  }
  const boxes = (): SceneStepBox[] => {
    const origin = scroller.getBoundingClientRect().top - scroller.scrollTop
    return steps().map((step) => {
      const rect = step.getBoundingClientRect()
      return { top: rect.top - origin, height: rect.height }
    })
  }
  const maxScroll = () => scroller.scrollHeight - scroller.clientHeight

  const measure = () => {
    frame = 0
    if (pending !== undefined) return
    const next = findActiveSceneIndex(boxes(), scroller.scrollTop, maxScroll(), line())
    if (next === active) return
    active = next
    onActiveChange(next, "scroll")
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(measure)
  }
  const settle = () => {
    if (pending === undefined) return
    pending = undefined
    schedule()
  }
  const interrupt = () => settle()

  scroller.addEventListener("scroll", schedule, { passive: true })
  scroller.addEventListener("scrollend", settle)
  scroller.addEventListener("wheel", interrupt, { passive: true })
  scroller.addEventListener("touchstart", interrupt, { passive: true })
  scroller.addEventListener("keydown", interrupt)
  const resize = new ResizeObserver(schedule)
  resize.observe(scroller)

  const jump = (index: number, smooth: boolean) => {
    const list = boxes()
    const box = list[clampSceneIndex(index, list.length)]
    if (!box) return false
    const top = sceneScrollTarget(box, line(), maxScroll())
    const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches
    if (Math.abs(scroller.scrollTop - top) < 1) return false
    scroller.scrollTo({ top, behavior: smooth && !reduce ? "smooth" : "auto" })
    return true
  }

  if (initial > 0) jump(initial, false)

  return {
    goTo(index, smooth = true) {
      const count = steps().length
      if (!count) return
      const next = clampSceneIndex(index, count)
      pending = next
      if (next !== active) {
        active = next
        onActiveChange(next, "navigation")
      }
      if (!jump(next, smooth)) settle()
    },
    sync: schedule,
    destroy() {
      if (frame) cancelAnimationFrame(frame)
      resize.disconnect()
      scroller.removeEventListener("scroll", schedule)
      scroller.removeEventListener("scrollend", settle)
      scroller.removeEventListener("wheel", interrupt)
      scroller.removeEventListener("touchstart", interrupt)
      scroller.removeEventListener("keydown", interrupt)
    },
  }
}
