/**
 * Compaction for capture reports: the default response summarizes observed motion, identifies elements
 * once and retains endpoint samples. `compact: false` skips all of this.
 */
import { tidyAct } from "../page/bridge.ts"
import { deepEqual, isRecord, plain, rounded } from "../util/json.ts"

type Row = Record<string, any>

const ELEMENT_FIELDS = ["element", "focusedElement", "relatedElement"] as const
const LIFECYCLE_NAMES = { property: "properties", animationName: "animationNames" } as const

/** Describe each element once and refer to it by id from events, samples and animations. */
function elementTable(report: Row) {
  const table: Record<string, Row> = {}
  const intern = (row: Row) => {
    for (const field of ELEMENT_FIELDS) {
      const element = row[field]
      if (!isRecord(element)) continue
      const id = element.elementId as string
      if (!(id in table)) {
        const entry: Row = Object.fromEntries(
          Object.entries(element).filter(
            ([key, value]) =>
              key !== "elementId" && value !== null && value !== "" && !(Array.isArray(value) && !value.length),
          ),
        )
        for (const relation of ["labelledBy", "describedBy"]) {
          if (!(relation in entry)) continue
          const refs = entry[relation] as { id: string; exists: boolean }[]
          const broken = refs.filter((ref) => !ref.exists).map((ref) => ref.id)
          entry[relation] = refs.map((ref) => ref.id)
          if (broken.length) (entry.brokenRefs ??= []).push(...broken)
        }
        table[id] = entry
      }
      row[field] = id
    }
  }
  for (const name of ["events", "samples", "animations", "domStateChanges"]) {
    for (const row of report[name] ?? []) intern(row)
  }
  for (const track of report.elementTracks ?? []) for (const row of track.samples) intern(row)
  return table
}

const key = (...parts: unknown[]) => JSON.stringify(parts)

/** Fold per-longhand lifecycle events that fire together on one element into one row. */
function mergedEvents(events: Row[]) {
  const started = new Set(
    events
      .filter((event) => event.type === "transitionstart")
      .map((event) => key(event.element, event.property, event.pseudoElement, event.ms)),
  )
  const rows: Row[] = []
  const groups = new Map<string, Row>()
  for (let event of events) {
    const kind = event.type as string
    if (!kind.startsWith("transition") && !kind.startsWith("animation")) {
      rows.push(event)
      continue
    }
    // An undelayed transition runs and starts in the same instant.
    if (kind === "transitionrun" && started.has(key(event.element, event.property, event.pseudoElement, event.ms)))
      continue
    event = Object.fromEntries(
      Object.entries(event).filter(
        ([name, value]) => !(name === "pseudoElement" && value === "") && !(name === "elapsedTimeMs" && value === 0),
      ),
    )
    const group = key(kind, event.element, event.ms, event.pseudoElement, event.elapsedTimeMs)
    const row = groups.get(group)
    if (!row) {
      groups.set(group, event)
      rows.push(event)
      continue
    }
    for (const [single, plural] of Object.entries(LIFECYCLE_NAMES)) {
      if (!(single in event)) continue
      if (single in row) {
        row[plural] = [row[single]]
        delete row[single]
      }
      const names: unknown[] = (row[plural] ??= [])
      if (!names.includes(event[single])) names.push(event[single])
    }
  }
  return rows
}

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

const camel = (name: unknown) => String(name).replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())

/** Animations started together on one element with identical timing share one progress curve. */
function mergedAnimations(animations: Row[]) {
  const rows: Row[] = []
  const groups = new Map<string, Row[]>()
  for (const animation of animations) {
    // Longhands of one transition are discovered in the same frame, a fraction of a millisecond apart.
    const group = key(
      animation.element,
      animation.timelineStartMs,
      animation.durationMs,
      animation.delayMs,
      animation.easing,
      animation.preexisting,
      animation.finite,
      animation.status,
      animation.terminalEvents.map((event: Row) => event.type),
    )
    const candidates = groups.get(group) ?? []
    let row = candidates.find(
      (candidate) =>
        Math.abs(candidate.ms - animation.ms) < 2 && Math.abs((candidate.endedMs || 0) - (animation.endedMs || 0)) < 2,
    )
    if (!row) {
      row = { ...animation }
      candidates.push(row)
      groups.set(group, candidates)
      rows.push(row)
      continue
    }
    if ("name" in row) {
      row.names = [row.name]
      delete row.name
    }
    if (!row.names.includes(animation.name)) row.names.push(animation.name)
    row.properties = [...row.properties, ...animation.properties.filter((p: string) => !row!.properties.includes(p))]
  }
  for (const row of rows) {
    const names: unknown[] = row.names ?? [row.name]
    // A CSS transition's name is its property. Keep properties only when they add information.
    if (deepEqual(names.map(camel).sort(byText), [...row.properties].sort(byText))) delete row.properties
    const [timing, ...keyframes] = row.easing as string[]
    row.easing = timing
    const keyframeEasing = keyframes.filter((easing) => easing !== "linear")
    if (keyframeEasing.length) row.keyframeEasing = keyframeEasing
    if (row.preexisting === false) delete row.preexisting
    if (row.finite === true) delete row.finite
    delete row.progress
    for (const event of row.terminalEvents) if (event.currentTimeMs == null) delete event.currentTimeMs
  }
  return rows
}

/** Sibling pieces with the same observed start, timing, properties and terminal outcome
 * share one compact row. Each retarget has its own timeline start. */
function groupPieces(rows: Row[]) {
  const groups = new Map<string, Row>()
  return rows.filter((row) => {
    const { parentElementId, timelineStartMs } = row
    delete row.parentElementId
    delete row.timelineStartMs
    if (!parentElementId || timelineStartMs == null) return true
    const signature = key(
      parentElementId,
      timelineStartMs,
      row.ms,
      row.durationMs,
      row.delayMs,
      row.easing,
      row.keyframeEasing,
      row.properties,
      row.names ?? row.name,
      row.finite,
      row.preexisting,
      row.status,
      row.terminalEvents.map((e: Row) => [e.type, e.nearestFrameIndex, e.currentTimeMs]),
    )
    const first = groups.get(signature)
    if (
      first &&
      first.element !== row.element &&
      !first.additionalElements?.includes(row.element) &&
      Math.abs((first.endedMs ?? 0) - (row.endedMs ?? 0)) < 2
    ) {
      ;(first.additionalElements ??= []).push(row.element)
      return false
    }
    groups.set(signature, row)
    return true
  })
}

/** Give repeated curves a short lookup key, including curves supplied on keyframes. */
function internEasings(rows: Row[]) {
  const counts = new Map<string, number>()
  for (const row of rows)
    for (const value of [row.easing, ...(row.keyframeEasing ?? [])]) {
      if (typeof value === "string" && value.length > 12) counts.set(value, (counts.get(value) ?? 0) + 1)
    }
  const refs = new Map<string, string>()
  for (const [value, count] of counts) if (count > 1) refs.set(value, "ease" + (refs.size + 1))
  if (!refs.size) return undefined
  for (const row of rows) {
    if (refs.has(row.easing)) {
      row.easingRef = refs.get(row.easing)
      delete row.easing
    }
    if (row.keyframeEasing) row.keyframeEasing = row.keyframeEasing.map((value: string) => refs.get(value) ?? value)
  }
  return Object.fromEntries([...refs].map(([value, ref]) => [ref, value]))
}

/** A bounded preview keeps the endpoints, even on a long path. */
function preview<T>(rows: T[], limit: number) {
  if (rows.length <= limit) return rows
  return Array.from({ length: limit }, (_, i) => rows[Math.round((i * (rows.length - 1)) / (limit - 1))])
}

/** Describe the full excursion even when an element returns to its starting position. */
function summarizeSamples(points: Row[]) {
  const rects: number[][] = points.flatMap((point) => (point.rect ? [point.rect] : []))
  const opacities = points.flatMap((point) => (point.opacity == null ? [] : [Number(point.opacity)]))
  const geometry = rects.length
    ? {
        rectMin: [0, 1, 2, 3].map((i) => Math.min(...rects.map((rect) => rect[i]))),
        rectMax: [0, 1, 2, 3].map((i) => Math.max(...rects.map((rect) => rect[i]))),
      }
    : {}
  const changeWindowsMs: Record<string, [number, number]> = {}
  for (let i = 1; i < points.length; i++) {
    for (const field of new Set([...Object.keys(points[i - 1]), ...Object.keys(points[i])])) {
      if (field !== "ms" && field !== "nearestFrameIndex" && !deepEqual(points[i][field], points[i - 1][field])) {
        const window = (changeWindowsMs[field] ??= [points[i].ms, points[i].ms])
        window[1] = points[i].ms
      }
    }
  }
  return {
    sampleCount: points.length,
    changeWindowsMs,
    ...geometry,
    ...(opacities.length ? { opacityRange: [Math.min(...opacities), Math.max(...opacities)] } : {}),
  }
}

function compactVisualMotion(motion: Row) {
  const changes: Row[] = motion.changes ?? []
  delete motion.changes
  delete motion.channelThreshold
  delete motion.minimumPixels
  motion.changedFrames = changes.length
  if (changes.length)
    motion.peak = changes.reduce((peak, change) => (change.changedPixels > peak.changedPixels ? change : peak))
  return motion
}

/** Keep package paths and the shortest distinct trailing path for each deployed script in this stack. */
function shortStack(frames: string[]) {
  const locations = frames.map((frame) => {
    const match = /((?:https?|file):\/\/\S+):(\d+):(\d+)(\)?)$/.exec(frame)
    const url = match && URL.parse(match[1])
    if (!url || !match) return null
    const marker = "/node_modules/"
    const start = url.pathname.lastIndexOf(marker)
    const path =
      start >= 0
        ? url.pathname.slice(start + marker.length).replace(/^((?:@[^/]+\/)?[^/]+)\/dist\//, "$1/")
        : url.host + url.pathname
    return { match, path, shorten: start < 0 && /\.(?:[cm]?js|jsx|[cm]?ts|tsx)$/i.test(url.pathname) }
  })
  return frames.map((frame, index) => {
    const location = locations[index]
    if (!location) return frame
    const { match, path } = location
    let label = path
    if (location.shorten) {
      const parts = path.split("/")
      for (let i = parts.length - 1; i > 0; i--) {
        const suffix = parts.slice(i).join("/")
        if (
          locations.every(
            (other) => !other || other.path === path || (other.path !== suffix && !other.path.endsWith("/" + suffix)),
          )
        ) {
          label = suffix
          break
        }
      }
    }
    return frame.slice(0, match.index) + label + ":" + match[2] + ":" + match[3] + match[4]
  })
}

export function compactCapture(raw: Row): Row {
  let report: Row = rounded(plain(raw))
  // Per-frame timestamps and pixel counts are for scripts; sodium_frame reads any frame's time on demand.
  if ("recordedFrameTimesMs" in report) {
    report.recordedFrames = report.recordedFrameTimesMs.length
    delete report.recordedFrameTimesMs
  }
  delete report.frameClock
  if (report.playbackRate === 1) delete report.playbackRate
  if (isRecord(report.visualMotion)) report.visualMotion = compactVisualMotion(report.visualMotion)
  const elements = elementTable(report)
  if ("events" in report) {
    // A tracked CSS transition already carries its timing, progress and terminal events. Keep lifecycle
    // events only for transitions no animation record covers, such as one that ran between two samples.
    const covered = new Set((report.animations ?? []).map((animation: Row) => key(animation.element, animation.name)))
    report.events = mergedEvents(
      report.events.filter(
        (event: Row) =>
          !(
            event.type.startsWith("transition") &&
            !event.pseudoElement &&
            covered.has(key(event.element, event.property))
          ),
      ),
    )
  }
  if ("animations" in report) {
    report.animations = groupPieces(mergedAnimations(report.animations))
    const easings = internEasings(report.animations)
    if (easings) report.easings = easings
  }
  if (report.samples?.length) {
    report.sampleSummary = summarizeSamples(report.samples)
    report.samples = preview(report.samples, 2)
  }
  for (const track of report.elementTracks ?? []) {
    Object.assign(track, summarizeSamples(track.samples))
    track.samples = preview(track.samples, 2)
  }
  if (report.pointerTrace?.length > 8) {
    report.pointerTraceCount = report.pointerTrace.length
    report.pointerTrace = preview(report.pointerTrace, 8)
  }
  report.actionResult = tidyAct(report.actionResult) ?? null
  const results = [
    report.actionResult,
    ...(report.actionResult?.steps ?? []).filter((step: Row) => step.kind === "path").map((step: Row) => step.result),
  ]
  for (const result of results) {
    const focus = result?.focusChange
    if (focus?.stack?.length) {
      focus.stack = shortStack(focus.stack)
      focus.caller = focus.stack[0]
    }
  }
  report = Object.fromEntries(
    Object.entries(report).filter(
      ([name, value]) =>
        name === "findings" ||
        name === "actionResult" ||
        (!(Array.isArray(value) && value.length === 0) && !(name.startsWith("discarded") && value === 0)),
    ),
  )
  if (Object.keys(elements).length) report.elements = elements
  return report
}
