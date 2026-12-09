/** Keeps the latest capture and up to twelve named ones for sodium_frame and sodium_compare. */
import { ToolError } from "../util/errors.ts"

export const MAX_SAVED_CAPTURES = 12

/** A JPEG with its time on the capture's clock, in milliseconds. */
export type Frame = { ms: number; data: Buffer }

export type CaptureRecord = {
  /** The raw report, before compaction. */
  report: Record<string, any>
  /** Every retained frame, in time order. */
  recording: Frame[]
  /** The frames shown in the filmstrip. */
  frames: Frame[]
  /** What the capture was recorded with, for sodium_compare's configuration differences. */
  config: Record<string, unknown>
}

export class CaptureStore {
  latest: CaptureRecord | null = null
  readonly saved = new Map<string, CaptureRecord>()

  /** Make `record` the latest capture and, with a name, keep it. Annotates the report with its id. */
  retain(name: string | undefined, record: CaptureRecord) {
    record.report.captureId = name ?? "latest"
    this.latest = record
    if (name === undefined) return
    this.saved.delete(name)
    if (this.saved.size >= MAX_SAVED_CAPTURES) {
      const oldest = this.saved.keys().next().value!
      this.saved.delete(oldest)
      record.report.evictedCapture = oldest
    }
    this.saved.set(name, record)
  }

  get(name: string): CaptureRecord {
    const capture = name === "latest" ? this.latest : this.saved.get(name)
    if (!capture) {
      throw new ToolError(`Capture '${name}' is unavailable. Saved captures: ${JSON.stringify([...this.saved.keys()])}`)
    }
    return capture
  }

  names() {
    return [...this.saved.keys()]
  }

  clear() {
    this.latest = null
    this.saved.clear()
  }
}
