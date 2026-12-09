/**
 * Compaction for capture reports: the default response keeps what the trace observed while
 * describing each element once and folding repeated rows. `compact: false` skips all of this.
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
    const previous: Row = {}
    for (const point of row.progress) {
      for (const field of ["status", "iteration"]) {
        if (field in previous && deepEqual(previous[field], point[field])) delete point[field]
        else previous[field] = point[field]
      }
    }
    for (const event of row.terminalEvents) if (event.currentTimeMs == null) delete event.currentTimeMs
  }
  return rows
}

/** Keep the first and last samples whole and the rest as changed fields. */
function deltaSamples(samples: Row[]) {
  return samples.map((sample, index) => {
    const previous = index ? samples[index - 1] : null
    if (
      !previous ||
      index === samples.length - 1 ||
      !deepEqual(Object.keys(previous).sort(), Object.keys(sample).sort())
    ) {
      return sample
    }
    return Object.fromEntries(
      Object.entries(sample).filter(([name, value]) => name === "ms" || !deepEqual(previous[name], value)),
    )
  })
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
  if ("animations" in report) report.animations = mergedAnimations(report.animations)
  if ("samples" in report) report.samples = deltaSamples(report.samples)
  report.actionResult = tidyAct(report.actionResult) ?? null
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
