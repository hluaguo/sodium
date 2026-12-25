import { createEffect, createSignal } from "solid-js"
import { UploadQueue, type UploadFile } from "@/components/ui/upload-progress-card"

const initial: UploadFile[] = [
  { id: "film", name: "launch-film.mp4", size: 184_000_000, progress: 62, status: "error", error: "Connection lost" },
  { id: "photos", name: "press-photos.zip", size: 48_600_000, progress: 100 },
  { id: "guidelines", name: "brand-guidelines.pdf", size: 6_200_000, progress: 100 },
]

export function Example() {
  const [files, setFiles] = createSignal(initial)
  const update = (id: string, change: Partial<UploadFile>) =>
    setFiles((list) => list.map((file) => (file.id === id ? { ...file, ...change } : file)))

  createEffect(
    () => files().some((file) => file.status === "uploading"),
    (sending) => {
      if (!sending) return
      const timer = setInterval(
        () =>
          setFiles((list) =>
            list.map((file) => {
              if (file.status !== "uploading") return file
              const progress = Math.min(100, file.progress + 1.5)
              return { ...file, progress, status: progress === 100 ? "complete" : "uploading" }
            }),
          ),
        100,
      )
      return () => clearInterval(timer)
    },
  )

  return (
    <div style={{ width: "min(100%, 32rem)", "min-width": "0" }}>
      <UploadQueue
        label="Launch files"
        files={files()}
        maxSize={500_000_000}
        onAdd={(added) =>
          setFiles((list) => [
            ...added.map<UploadFile>((file) => ({
              id: crypto.randomUUID(),
              name: file.name,
              size: file.size,
              progress: 0,
              status: "uploading",
            })),
            ...list,
          ])
        }
        onCancel={(id) => update(id, { status: "canceled" })}
        onRetry={(id) => update(id, { status: "uploading", error: undefined })}
        onRemove={(id) => setFiles((list) => list.filter((file) => file.id !== id))}
      />
    </div>
  )
}
