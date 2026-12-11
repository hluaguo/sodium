/**
 * One capture: install the in-page observer, start the screencast (and optionally accessibility
 * sampling), dispatch the input, wait for the motion it started, then assemble the report.
 */
import type { CDPSession, ElementHandle, JSHandle, Page } from "playwright-core"
import { componentCount, failedOutcome, stateDelta } from "../page/bridge.ts"
import { currentUrl, nextFrames, readState, startObserver, type PageState } from "../page/scripts.ts"
import { present, resolve, type Target } from "../page/targets.ts"
import { conciseError, errorMessage, isContextLoss, ToolError } from "../util/errors.ts"
import { nearestIndex } from "../util/json.ts"
import { monotonic, sleep } from "../util/time.ts"
import { cropFrames, filmstrip, visualMotion, type Crop, type PointerPoint } from "../images/sheets.ts"
import { actionTarget, interact, runSequence, type Action, type InputAction } from "./actions.ts"
import { compactCapture } from "./compact.ts"
import { motionFindings } from "./findings.ts"
import { AccessibilityRecorder, FrameRecorder } from "./recorders.ts"
import type { CaptureStore } from "./store.ts"
import { viewportCrop } from "./regions.ts"

export type CaptureOptions = {
  action: Action
  watch?: string
  duration_ms: number
  frames: number
  playback_rate: number
  /** "target" crops around the action's target. */
  region?: Target
  padding: number
  wait_for_end: boolean
  show_cursor: boolean
  watches?: Record<string, string>
  accessibility: boolean
  compact: boolean
  snapshot: "diff" | "full" | "none"
  save_as?: string
}

export type CaptureResult = { report: Record<string, unknown>; image?: Buffer; failed: boolean }

const OBSERVATION_LIMIT_S = 4

export async function recordCapture(page: Page, store: CaptureStore, options: CaptureOptions): Promise<CaptureResult> {
  const { action, watch, watches, region, padding, snapshot } = options
  let target: ElementHandle | null = null
  let component: ElementHandle | null = null
  let observer: JSHandle | null = null
  let cdp: CDPSession | null = null
  let recorder: FrameRecorder | null = null
  let axRecorder: AccessibilityRecorder | null = null
  let recordingStopped = false
  let stopped = false
  let task: Promise<unknown> | null = null
  let crop: Crop | null = null
  let deferred = false
  const fail = (report: Record<string, unknown>): CaptureResult => ({ report, failed: true })
  try {
    if (watch) await page.evaluate((selector) => document.querySelector(selector) !== null, watch)
    if (watches) {
      try {
        await page.evaluate(
          (selectors) => Object.values(selectors).forEach((s) => document.querySelectorAll(s)),
          watches,
        )
      } catch (error) {
        return fail({ error: errorMessage(error) })
      }
    }
    const actionTargetSpec = actionTarget(action)
    if (actionTargetSpec) {
      try {
        target = await resolve(page, actionTargetSpec)
      } catch (error) {
        return fail({ error: errorMessage(error), target: actionTargetSpec })
      }
      if (action.kind !== "scroll" || !action.container) {
        await target.scrollIntoViewIfNeeded()
        await nextFrames(page)
      }
    }
    if (region === "target" && !target) {
      return fail({ error: "region='target' requires an action with a target; specify a separate region." })
    }
    if (region !== undefined) {
      try {
        component = region === "target" ? target : await present(page, region)
        if (component) {
          if (!target) {
            await component.scrollIntoViewIfNeeded()
            await nextFrames(page)
          }
          crop = await viewportCrop(page, component, padding)
        }
      } catch (error) {
        if (!(error instanceof ToolError)) return fail({ error: errorMessage(error) })
        if (component === target || !error.message.includes("visible bounds")) return fail({ error: error.message })
        await component?.dispose()
        component = null
      }
      // A region the action reveals, such as a toast or popup, is located once the recording ends.
      deferred = component === null
    }
    cdp = await page.context().newCDPSession(page)
    if (options.playback_rate !== 1) {
      await cdp.send("Animation.enable")
      await cdp.send("Animation.setPlaybackRate", { playbackRate: options.playback_rate })
    }
    const initialUrl = await currentUrl(page)
    const before: PageState | null = snapshot !== "none" ? await readState(page) : null
    observer = await startObserver(page, {
      target,
      watch: watch ?? null,
      watches: watches ?? {},
      accessibility: options.accessibility,
      region: component,
      bridgeSnapshots: snapshot !== "none",
    })
    const epochMs = await observer.evaluate((stop: any) => stop.epochMs as number)
    if (options.accessibility) {
      axRecorder = new AccessibilityRecorder(cdp, epochMs)
      await axRecorder.start()
    }
    recorder = new FrameRecorder(cdp, epochMs)
    await recorder.start()
    await observer.evaluate((stop: any) => stop.markAction())
    let start = monotonic()
    let outcome: unknown
    let failed = false
    const settled = (promise: Promise<unknown>) =>
      promise.then(
        (value) => {
          outcome = value
          failed = failedOutcome(value)
        },
        (error) => {
          outcome = { error: conciseError(error) }
          failed = true
        },
      )
    if (action.kind === "sequence") {
      task = settled(runSequence(page, action, epochMs))
      await task
      start = monotonic()
      await sleep(options.duration_ms)
    } else if (action.kind === "path") {
      task = settled(interact(page, action, target))
      await task
      start = monotonic()
      await sleep(options.duration_ms)
    } else {
      task = settled(interact(page, action as InputAction, target))
      await sleep(options.duration_ms)
      await task
    }
    if (options.wait_for_end) {
      try {
        while (
          monotonic() - start < OBSERVATION_LIMIT_S &&
          (await observer.evaluate((stop: any) => stop.pending() as boolean))
        ) {
          await sleep(25)
        }
      } catch {
        // A navigation may have replaced the observed document.
      }
    }
    await sleep(50) // Allow the last paint to reach the screencast.
    await recorder.stop()
    recordingStopped = true
    const axTimeline = axRecorder ? await axRecorder.stop() : null
    let telemetry: Record<string, any>
    // A navigation destroys the old observer; keep the frames and the new document's state.
    try {
      telemetry = await observer.evaluate((stop: any) => stop())
      stopped = true
    } catch (error) {
      if (!isContextLoss(error)) throw error
      telemetry = { note: "Navigation replaced the recorded document." }
    }
    const after: PageState | null = snapshot !== "none" ? await readState(page) : null
    const regionNote: Record<string, unknown> = {}
    if (deferred) {
      try {
        component = await present(page, region as Target)
        if (!component) throw new ToolError("No element matches the region after the action.")
        crop = await viewportCrop(page, component, padding)
        regionNote.regionResolved = "after"
      } catch (error) {
        regionNote.regionUnavailable = error instanceof ToolError ? error.message : conciseError(error)
      }
    }
    const recording = await cropFrames(recorder.sorted(), crop)
    if (!recording.length) throw new Error("The recording retained no frames.")
    const times = recording.map((frame) => frame.ms)
    const nearest = (ms: number) => nearestIndex(times, ms)
    const indices = filmstripIndices(times, options.frames)
    const stripFrames = indices.map((index) => recording[index])
    for (const event of telemetry.events ?? []) {
      if (event.type.startsWith("transition") || event.type.startsWith("animation"))
        event.nearestFrameIndex = nearest(event.ms)
    }
    for (const animation of telemetry.animations ?? []) {
      for (const event of animation.terminalEvents) event.nearestFrameIndex = nearest(event.ms)
    }
    for (const event of telemetry.pointerTrace ?? []) event.nearestFrameIndex = nearest(event.ms)
    for (const track of telemetry.elementTracks ?? [])
      for (const point of track.samples) point.nearestFrameIndex = nearest(point.ms)
    for (const event of telemetry.domStateChanges ?? []) event.nearestFrameIndex = nearest(event.ms)
    if (axTimeline) {
      for (const change of axTimeline.changes) change.nearestFrameIndex = nearest(change.ms as number)
      telemetry.accessibilityTimeline = axTimeline
    }
    if (action.kind === "sequence" && outcome && typeof outcome === "object") {
      for (const step of (outcome as { steps?: Record<string, any>[] }).steps ?? []) {
        for (const boundary of ["started", "ended"]) {
          const ms = step[boundary + "Ms"]
          if (ms != null) step[boundary + "FrameIndex"] = nearest(ms)
        }
      }
    }
    let report: Record<string, any> = {
      actionResult: outcome ?? null,
      playbackRate: options.playback_rate,
      frameTimesMs: stripFrames.map((frame) => frame.ms),
      recordedFrameTimesMs: times,
      filmstripFrameIndices: indices,
      discardedFrames: recorder.dropped,
      frameClock: "chromium-screencast",
      unfinishedAnimations: telemetry.unfinishedAnimations ?? [],
      visualMotion: await visualMotion(recording),
      findings: motionFindings(telemetry, action, watch),
      ...telemetry,
    }
    if (crop) report.captureRegion = { x: crop[0], y: crop[1], width: crop[2] - crop[0], height: crop[3] - crop[1] }
    Object.assign(report, regionNote)
    if (snapshot === "full") Object.assign(report, { before, after })
    else if (snapshot === "diff") {
      report.componentCount = componentCount(after!)
      report.stateDiff = stateDelta(before!, after!)
    }
    const finalUrl = await currentUrl(page)
    if (finalUrl !== initialUrl) report.url = finalUrl
    const config: Record<string, unknown> = {
      url: initialUrl,
      viewport: page.viewportSize(),
      action,
      region: region ?? null,
      captureRegion: report.captureRegion ?? null,
      padding,
      watch: watch ?? null,
      watches: watches ?? {},
      playbackRate: options.playback_rate,
      durationMs: options.duration_ms,
      waitForEnd: options.wait_for_end,
      accessibility: options.accessibility,
      reducedMotion: report.reducedMotion ?? null,
      theme: await page.evaluate(() => (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")),
    }
    store.retain(options.save_as, { report, recording, frames: stripFrames, config })
    if (options.compact) report = compactCapture(report)
    const pointer = options.show_cursor ? ((telemetry.pointerTrace as PointerPoint[] | undefined) ?? []) : []
    return { report, image: await filmstrip(stripFrames, pointer, crop), failed }
  } finally {
    if (task) await task.catch(() => {})
    if (recorder && !recordingStopped) await recorder.stop().catch(() => {})
    if (axRecorder?.enabled) await axRecorder.stop(false).catch(() => {})
    if (observer) {
      if (!stopped) await observer.evaluate((stop: any) => stop()).catch(() => {}) // Navigation also removes listeners.
      await observer.dispose().catch(() => {})
    }
    if (cdp) {
      if (options.playback_rate !== 1) await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 }).catch(() => {})
      await cdp.detach().catch(() => {})
    }
    await target?.dispose().catch(() => {})
    if (component && component !== target) await component.dispose().catch(() => {})
  }
}

/** The first and last frames, with the rest spread across actual elapsed time. */
export function filmstripIndices(times: number[], limit: number): number[] {
  if (limit === 1) return [times.length - 1]
  if (times.length <= limit) return times.map((_, index) => index)
  const start = times[0]
  const end = times[times.length - 1]
  const chosen = [0]
  for (let i = 1; i < limit - 1; i++) {
    const desired = start + ((end - start) * i) / (limit - 1)
    const low = chosen[chosen.length - 1] + 1
    const high = times.length - (limit - i) + 1
    let best = low
    for (let j = low; j < high; j++) if (Math.abs(times[j] - desired) < Math.abs(times[best] - desired)) best = j
    chosen.push(best)
  }
  return [...chosen, times.length - 1]
}
