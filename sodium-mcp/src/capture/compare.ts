import { comparisonSheet } from "../images/sheets.ts"
import { ToolError } from "../util/errors.ts"
import { deepEqual } from "../util/json.ts"
import type { CaptureRecord, CaptureStore } from "./store.ts"

type Row = Record<string, any>

const round3 = (value: number) => Math.round(value * 1000) / 1000

function captureMeasurements(capture: CaptureRecord) {
  const report = capture.report
  const start: number | undefined = report.actionStartedMs
  const changed = (report.visualMotion?.changes ?? [])
    .filter((point: Row) => start !== undefined && start !== null && point.ms >= start)
    .map((point: Row) => point.ms - start!)
  const animations = (report.animations ?? []).filter((animation: Row) => !animation.preexisting)
  const ended = (type: string) =>
    animations.filter((animation: Row) => animation.terminalEvents.some((event: Row) => event.type === type)).length
  return {
    firstVisualChangeAfterInputMs: changed.length ? round3(changed[0]) : null,
    lastVisualChangeAfterInputMs: changed.length ? round3(changed[changed.length - 1]) : null,
    changedFramesAfterInput: changed.length,
    recordedFrames: capture.recording.length,
    discardedFrames: report.discardedFrames ?? 0,
    maxObservedTravelPx: report.maxObservedTravelPx ?? null,
    animationsStarted: animations.length,
    animationsFinished: ended("finish"),
    animationsCancelled: ended("cancel"),
    unfinishedAnimations: (report.unfinishedAnimations ?? []).length,
    discardedAnimations: report.discardedAnimations ?? 0,
  }
}

const TRACKED_FIELDS = ["opacity", "transform", "filter", "backdropFilter", "clipPath", "borderRadius", "visibility"]

function trackMeasurements(capture: CaptureRecord) {
  const tracks = capture.report.elementTracks
  if (!tracks?.length) return
  const measurements: Record<string, unknown> = {}
  for (const track of tracks) {
    const points: Row[] = track.samples
    const rectangles: number[][] = points.filter((point) => point.rect != null).map((point) => point.rect)
    const opacities = points.filter((point) => point.opacity != null).map((point) => Number(point.opacity))
    measurements[track.label] = {
      selector: track.selector,
      presentSamples: rectangles.length,
      missingSamples: points.filter((point) => point.matchCount === 0).length,
      ambiguousSamples: points.filter((point) => point.matchCount > 1).length,
      rectMin: rectangles.length ? [0, 1, 2, 3].map((i) => Math.min(...rectangles.map((rect) => rect[i]))) : null,
      rectMax: rectangles.length ? [0, 1, 2, 3].map((i) => Math.max(...rectangles.map((rect) => rect[i]))) : null,
      opacityRange: opacities.length ? [Math.min(...opacities), Math.max(...opacities)] : null,
      distinctValues: Object.fromEntries(
        TRACKED_FIELDS.map((field) => [
          field,
          new Set(points.filter((point) => field in point).map((point) => JSON.stringify(point[field]))).size,
        ]),
      ),
      discardedSamples: track.discardedSamples,
    }
  }
  return measurements
}

function accessibilityMeasurements(capture: CaptureRecord) {
  const timeline = capture.report.accessibilityTimeline
  if (!timeline) return null
  const nodes = new Map<string, Row>()
  const focusChanges: Row[] = []
  let previousFocus: Row[] | null = null
  const dialogs = new Map<string, Row>()
  const start: number | undefined = capture.report.actionStartedMs
  for (const change of timeline.changes) {
    for (const nodeId of change.removed) nodes.delete(nodeId)
    for (const node of [...change.added, ...change.updated]) {
      nodes.set(node.nodeId, node)
      if (node.role === "dialog" || node.role === "alertdialog")
        dialogs.set(node.nodeId, { role: node.role, name: node.name })
    }
    const focused = [...nodes.values()].filter((node) => node.state.focused)
    const controls = focused.filter((node) => node.role !== "RootWebArea")
    const focus = (controls.length ? controls : focused).map((node) => ({ role: node.role, name: node.name }))
    if (!deepEqual(focus, previousFocus)) {
      focusChanges.push({ ms: start != null ? round3(change.ms - start) : change.ms, focused: focus })
      previousFocus = focus
    }
  }
  return {
    focusChanges,
    dialogsObserved: [...dialogs.values()],
    samplesTaken: timeline.samplesTaken,
    errors: timeline.errors,
  }
}

export async function compareCaptures(
  store: CaptureStore,
  baseline: string,
  candidate: string,
  frames: number,
  atMs: number[] | undefined,
  diff = false,
  includeImage = true,
) {
  if (diff && !includeImage) throw new ToolError("image=false cannot be combined with diff=true.")
  const before = store.get(baseline)
  const after = store.get(candidate)
  const baselineMeasurements = captureMeasurements(before)
  const candidateMeasurements = captureMeasurements(after)
  const measurements = Object.fromEntries(
    Object.entries(baselineMeasurements).map(([key, a]) => {
      const b = candidateMeasurements[key as keyof typeof candidateMeasurements]
      const delta = typeof a === "number" && typeof b === "number" ? round3(b - a) : null
      return [key, { baseline: a, candidate: b, delta }]
    }),
  )
  const keys = [...new Set([...Object.keys(before.config), ...Object.keys(after.config)])].sort()
  const configurationDifferences = Object.fromEntries(
    keys
      .filter((key) => !deepEqual(before.config[key] ?? null, after.config[key] ?? null))
      .map((key) => [key, { baseline: before.config[key] ?? null, candidate: after.config[key] ?? null }]),
  )
  const { image, pairs } = await comparisonSheet(
    [
      { recording: before.recording, actionStartedMs: before.report.actionStartedMs },
      { recording: after.recording, actionStartedMs: after.report.actionStartedMs },
    ],
    frames,
    atMs,
    diff,
    includeImage,
  )
  const visualDiff = {
    pairsCompared: pairs.length,
    identicalPairs: 0,
    changedPairs: 0,
    sizeMismatchPairs: 0,
    maxChangedPercent: 0,
  }
  for (const { pixelDiff } of pairs) {
    if ("sizeMismatch" in pixelDiff) {
      visualDiff.sizeMismatchPairs++
      continue
    }
    if (pixelDiff.identical) visualDiff.identicalPairs++
    else visualDiff.changedPairs++
    visualDiff.maxChangedPercent = Math.max(visualDiff.maxChangedPercent, pixelDiff.changedPercent)
  }
  const baselineElements = trackMeasurements(before)
  const candidateElements = trackMeasurements(after)
  const report = {
    baseline,
    candidate,
    configurationDifferences,
    measurements,
    ...(baselineElements ? { baselineElements } : {}),
    ...(candidateElements ? { candidateElements } : {}),
    visualDiff,
    framePairs: pairs,
    baselineAccessibility: accessibilityMeasurements(before),
    candidateAccessibility: accessibilityMeasurements(after),
    alignment: "elapsed time from input dispatch",
    savedCaptures: store.names(),
  }
  return { report, image }
}
