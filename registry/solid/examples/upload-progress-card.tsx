import { createSignal } from "solid-js"
import { UploadProgressCard, type UploadState } from "@/components/ui/upload-progress-card"

export function Example(props: { progress?: number; status?: UploadState } = {}) {
  const [status, setStatus] = createSignal<UploadState>(() => props.status ?? "uploading")
  return (
    <div style={{ width: "min(100%, 20rem)", "min-width": "0" }}>
      <UploadProgressCard
        name="project-brief.pdf"
        size="2.4 MB"
        progress={props.progress ?? 64}
        status={status()}
        onCancel={() => setStatus("canceled")}
        onRetry={() => setStatus("uploading")}
      />
    </div>
  )
}
