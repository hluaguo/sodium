/**
 * Framework-neutral pieces of Sodium's ScrollScene: step and artwork types,
 * abstract monochrome artwork factories, and the scroll geometry used to
 * track and navigate chapters. No DOM writes, no framework imports.
 */

/** How a shape is painted. Colors come from Sodium tokens, so artwork follows light and dark themes. */
export type ScrollSceneTone =
  /** Solid foreground fill. */
  | "solid"
  /** Light foreground tint with a full-strength outline. */
  | "tint"
  /** Very light wash with a soft outline. */
  | "wash"
  /** Opaque surface fill with an outline; occludes planes behind it. */
  | "surface"
  /** Outline only. */
  | "line"
  /** Soft outline only. */
  | "faint"
  /** Soft dashed outline. */
  | "dash"
  /** Surface-colored stroke for marks drawn on top of solid shapes. */
  | "knockout"

export type ScrollSceneShape =
  | { type: "rect"; x: number; y: number; width: number; height: number; radius?: number; tone: ScrollSceneTone }
  | { type: "circle"; cx: number; cy: number; r: number; tone: ScrollSceneTone }
  | { type: "line"; x1: number; y1: number; x2: number; y2: number; tone: ScrollSceneTone }
  | { type: "path"; d: string; tone: ScrollSceneTone }

/** One flat layer of artwork, placed along the stage's depth axis. */
export type ScrollScenePlane = {
  /** Position on the depth axis, from `-1` (back) to `1` (front). */
  depth: number
  shapes: ScrollSceneShape[]
}

/** Layered vector artwork. Every plane shares one `viewBox`. */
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
  /** Layered artwork shown on the sticky stage while this step is active. */
  artwork?: ScrollSceneArtwork
}

/** `"layered"` separates artwork planes in 3D space; `"flat"` keeps a single plane and only crossfades. */
export type ScrollSceneDepth = "layered" | "flat"

/** Why the active chapter changed. */
export type ScrollSceneChangeReason = "scroll" | "navigation"

export type ScrollSceneChangeDetails = {
  reason: ScrollSceneChangeReason
}

// ---------- Indexing ----------

export function clampSceneIndex(index: number, count: number): number {
  if (count <= 0) return 0
  return Math.min(Math.max(Math.trunc(index), 0), count - 1)
}

/** Resolve a step id to a 0-based index; unknown or missing ids resolve to the first step. */
export function resolveSceneIndex(steps: readonly { id: string }[], id: string | undefined): number {
  if (!steps.length || !id) return 0
  const index = steps.findIndex((step) => step.id === id)
  return index >= 0 ? index : 0
}

/** Zero-padded position readout, e.g. `"02 / 05"`. */
export function formatSceneCounter(index: number, total: number): string {
  if (total <= 0) return "00 / 00"
  return `${formatSceneNumber(index, total)} / ${String(total).padStart(Math.max(2, String(total).length), "0")}`
}

/** Zero-padded 1-based chapter number, e.g. `"03"`. */
export function formatSceneNumber(index: number, total: number): string {
  const width = Math.max(2, String(Math.max(total, 1)).length)
  return String(clampSceneIndex(index, Math.max(total, 1)) + 1).padStart(width, "0")
}

/** Where a scene sits relative to the active one; drives the fallback transitions. */
export function sceneState(index: number, active: number): "before" | "active" | "after" {
  return index === active ? "active" : index < active ? "before" : "after"
}

// ---------- Scroll timelines ----------

/** The scroll timeline of the whole narrative; drives the progress hairline. */
export const SCENE_PROGRESS_TIMELINE = "--sd-scene-progress"

/** Named view timeline for step `index`; the matching scene subscribes to it. */
export function sceneTimelineName(index: number): string {
  return `--sd-scene-${index}`
}

/** `timeline-scope` value that hoists every step's view timeline to the component root. */
export function sceneTimelineScope(count: number): string {
  const names = [SCENE_PROGRESS_TIMELINE]
  for (let index = 0; index < count; index++) names.push(sceneTimelineName(index))
  return names.join(", ")
}

// ---------- Scroll geometry ----------

/** A step's box in scroller content coordinates (`offsetTop`-like, unaffected by scroll position). */
export type SceneStepBox = { top: number; height: number }

/**
 * The step whose box contains the focus line, given the current scroll position.
 * `line` is the focus line's offset from the scroller's top edge (the middle of the
 * band where steps are read). Ends of the scroll range snap to the first/last step.
 */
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

/** The scroll position that centers `box` on the focus line, clamped to the scroll range. */
export function sceneScrollTarget(box: SceneStepBox, line: number, maxScroll: number): number {
  const target = box.top + box.height / 2 - line
  return Math.round(Math.min(Math.max(target, 0), Math.max(maxScroll, 0)))
}

// ---------- Artwork factories ----------

const VIEW_W = 400
const VIEW_H = 300
const VIEW_BOX = `0 0 ${VIEW_W} ${VIEW_H}`
const CX = VIEW_W / 2
const CY = VIEW_H / 2

/** Deterministic pseudo-random sequence in [0, 1) so artwork renders identically everywhere. */
function sequence(seed: number) {
  let state = (Math.trunc(seed) || 1) >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

/** Evenly spread `count` depths across `[from, to]`. */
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

/** Sheets of equal size floating on separate planes: a stack that fans apart in depth. */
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

/** Concentric rings with satellites, each ring on its own plane. */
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

/** Rows of columns at stepped heights; rows recede in depth like a small terrain of bars. */
function lattice(options: { rows?: number; columns?: number; seed?: number } = {}): ScrollSceneArtwork {
  const rows = clampCount(options.rows, 3, 1, 4)
  const columns = clampCount(options.columns, 6, 3, 8)
  const random = sequence(options.seed ?? 7)
  const depths = spread(rows, -0.8, 0.8)
  const gap = 12
  const barW = Math.floor((252 - gap * (columns - 1)) / columns)
  const left = CX - (barW * columns + gap * (columns - 1)) / 2 - (rows - 1) * 4
  const base = 236
  // Repeat a single rhythm along the depth axis; independent random heights
  // on every plane make the silhouette read as overlapping noise.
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

/** Stacked waveforms on receding planes: a contour field. */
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

/** Nested rounded frames receding toward a solid core: an aperture you look into. */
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
  // Back to front so front planes paint last when depth is flattened.
  planes.reverse()
  return { viewBox: VIEW_BOX, planes }
}

/**
 * Abstract, monochrome artwork factories for ScrollScene stages. Each returns layered
 * vector data that both the React and Solid wrappers render identically and that
 * follows Sodium's theme tokens.
 */
export const scrollSceneArtwork = { stack, orbit, lattice, contour, aperture }

export type ScrollSceneArtworkKind = keyof typeof scrollSceneArtwork

/** Planes ordered back to front, so flat rendering paints front planes last. */
export function orderedScenePlanes(artwork: ScrollSceneArtwork | undefined): ScrollScenePlane[] {
  if (!artwork) return []
  return [...artwork.planes].sort((a, b) => a.depth - b.depth)
}

// ---------- DOM tracker ----------

export type ScrollSceneTracker = {
  /** Scroll so step `index` sits on the focus line. Smooth unless reduced motion is on or `smooth` is false. */
  goTo(index: number, smooth?: boolean): void
  /** Re-read positions and report the active step if it changed. */
  sync(): void
  destroy(): void
}

/**
 * Follows a contained scroll narrative, framework-free. It never moves the
 * reader on its own: it reads step positions on scroll (once per frame) and
 * reports which step sits on the focus line, and `goTo` scrolls only when asked.
 *
 * The focus line is the middle of the band where steps are read: the whole
 * scroller, or the part below the stage when the stage is stacked on top.
 */
export function trackScrollScene(
  scroller: HTMLElement,
  stage: HTMLElement,
  onActiveChange: (index: number, reason: ScrollSceneChangeReason) => void,
  initial = 0,
): ScrollSceneTracker {
  let active = initial
  let pending: number | undefined
  let frame = 0
  let timer: ReturnType<typeof setTimeout> | undefined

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
    if (timer) clearTimeout(timer)
    timer = undefined
    schedule()
  }
  // A reader's own input always wins over a navigation in flight.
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
    if (!box) return
    const top = sceneScrollTarget(box, line(), maxScroll())
    const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches
    scroller.scrollTo({ top, behavior: smooth && !reduce ? "smooth" : "auto" })
  }

  if (initial > 0) jump(initial, false)

  return {
    goTo(index, smooth = true) {
      const count = steps().length
      if (!count) return
      const next = clampSceneIndex(index, count)
      pending = next
      if (timer) clearTimeout(timer)
      // scrollend never fires when nothing moves, or in older engines.
      timer = setTimeout(settle, 1200)
      if (next !== active) {
        active = next
        onActiveChange(next, "navigation")
      }
      jump(next, smooth)
    },
    sync: schedule,
    destroy() {
      if (frame) cancelAnimationFrame(frame)
      if (timer) clearTimeout(timer)
      resize.disconnect()
      scroller.removeEventListener("scroll", schedule)
      scroller.removeEventListener("scrollend", settle)
      scroller.removeEventListener("wheel", interrupt)
      scroller.removeEventListener("touchstart", interrupt)
      scroller.removeEventListener("keydown", interrupt)
    },
  }
}
