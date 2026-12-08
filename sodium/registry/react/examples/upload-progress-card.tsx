import { useEffect, useState } from "react"
import { UploadProgressCard, type UploadState } from "@/components/ui/upload-progress-card"

export function Example(props: { progress?: number; status?: UploadState } = {}) {
  const [status, setStatus] = useState<UploadState>(props.status ?? "uploading")
  useEffect(() => setStatus(props.status ?? "uploading"), [props.status])
  return (
    <div style={{ width: "min(100%, 20rem)", minWidth: 0 }}>
      <UploadProgressCard
        name="project-brief.pdf"
        size="2.4 MB"
        progress={props.progress ?? 64}
        status={status}
        onCancel={() => setStatus("canceled")}
        onRetry={() => setStatus("uploading")}
      />
    </div>
  )
}
