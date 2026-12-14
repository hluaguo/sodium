"use client"
import { useEffect, useState } from "react"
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
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    const source = URL.createObjectURL(props.file)
    setUrl(source)
    return () => URL.revokeObjectURL(source)
  }, [props.file])
  return <img data-sd-file-preview="" src={url} alt="" width={44} height={44} />
}

export function Example() {
  const [error, setError] = useState("")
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
                <span style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                  <Thumbnail file={file} />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{file.name}</span>
                </span>
                <span data-sd-file-hint="">{formatFileSize(file.size)}</span>
                <FileInputItemRemove aria-label={"Remove " + file.name}>×</FileInputItemRemove>
              </>
            )}
          </FileInputItem>
        </FileInputList>
      </FileInput>
      <span role="status" style={{ color: "var(--sd-danger)", fontSize: "var(--sd-text-xs)" }}>
        {error}
      </span>
    </div>
  )
}
