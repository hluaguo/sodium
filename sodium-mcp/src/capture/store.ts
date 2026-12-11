import { ToolError } from "../util/errors.ts"

export const MAX_SAVED_CAPTURES = 12

export type Frame = { ms: number; data: Buffer }

export type CaptureRecord = {
  report: Record<string, any>
  recording: Frame[]
  frames: Frame[]
  config: Record<string, unknown>
}

export class CaptureStore {
  latest: CaptureRecord | null = null
  readonly saved = new Map<string, CaptureRecord>()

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
