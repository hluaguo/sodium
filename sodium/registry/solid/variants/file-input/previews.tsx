import { createEffect, createSignal } from "solid-js"
import {
  FileInput,
  FileInputDropzone,
  FileInputTrigger,
  FileInputList,
  FileInputItem,
  FileInputItemRemove,
  formatFileSize,
} from "@/components/ui/file-input"

function Thumbnail(props: { file: File }) {
  const [url, setUrl] = createSignal<string>()
  createEffect(
    () => props.file,
    (file) => {
      const source = URL.createObjectURL(file)
      setUrl(source)
      return () => URL.revokeObjectURL(source)
    },
  )
  return <img data-sd-file-preview="" src={url()} alt="" width={44} height={44} />
}

export function Example() {
  const [error, setError] = createSignal("")
  return (
    <div style={{ display: "grid", gap: "0.5rem", width: "min(100%,24rem)" }}>
      <FileInput
        aria-label="Project images"
        accept={["image/jpeg", "image/png", "image/webp"]}
        multiple
        maxFiles={3}
        maxSize={5000000}
        onValueChange={() => setError("")}
        onReject={() => setError("Choose up to three JPG, PNG or WebP images up to 5 MB each.")}
      >
        <FileInputDropzone>
          <strong>Drop up to three images</strong>
          <span data-sd-file-hint="">JPG, PNG or WebP · 5 MB each</span>
          <FileInputTrigger>Choose images</FileInputTrigger>
        </FileInputDropzone>
        <FileInputList aria-label="Image previews">
          <FileInputItem>
            {({ file }) => (
              <>
                <span style={{ display: "flex", gap: "0.75rem", "align-items": "center" }}>
                  <Thumbnail file={file} />
                  <span style={{ overflow: "hidden", "text-overflow": "ellipsis" }}>{file.name}</span>
                </span>
                <span data-sd-file-hint="">{formatFileSize(file.size)}</span>
                <FileInputItemRemove aria-label={"Remove " + file.name}>×</FileInputItemRemove>
              </>
            )}
          </FileInputItem>
        </FileInputList>
      </FileInput>
      <span role="status" style={{ color: "var(--sd-danger)", "font-size": "var(--sd-text-xs)" }}>
        {error()}
      </span>
    </div>
  )
}
