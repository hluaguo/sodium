export type UploadState = "uploading" | "complete" | "error" | "paused" | "canceled"
export type UploadFile = {
  id: string
  name: string
  size: number
  progress: number
  status?: UploadState
  error?: string
}

export const uploadGlyph = {
  uploading: "running",
  complete: "complete",
  error: "error",
  paused: "waiting",
  canceled: "skipped",
} as const

export const uploadLabel: Record<UploadState, string> = {
  uploading: "Uploading",
  complete: "Uploaded",
  error: "Upload failed",
  paused: "Paused",
  canceled: "Canceled",
}

export const uploadState = (file: { progress: number; status?: UploadState }): UploadState =>
  file.status ?? (file.progress >= 100 ? "complete" : "uploading")

export const uploadPercent = (file: { progress: number; status?: UploadState }) =>
  uploadState(file) === "complete" ? 100 : Math.min(100, Math.max(0, file.progress))

export function uploadDetail(file: UploadFile, format: (bytes: number) => string) {
  const percent = uploadPercent(file)
  return percent < 100 && percent > 0
    ? `${format((file.size * percent) / 100)} of ${format(file.size)}`
    : format(file.size)
}

export function uploadSummary(files: readonly UploadFile[]) {
  const count = (state: UploadState) => files.filter((file) => uploadState(file) === state).length
  const failed = count("error")
  const done = `${count("complete")} of ${files.length} uploaded`
  return failed ? `${done} · ${failed} failed` : done
}

export function uploadRejection(name: string, reasons: readonly string[], limit?: string) {
  if (reasons.includes("file-too-large")) return `${name} is larger than ${limit}.`
  if (reasons.includes("file-type")) return `${name} is a file type we can’t accept.`
  return `${name} couldn’t be added.`
}

export function focusNextUpload(button: HTMLElement) {
  const row = button.closest("li")
  const next = row?.nextElementSibling ?? row?.previousElementSibling
  const target = next ?? button.closest('[data-slot="upload-queue"]')
  target?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true })
}
