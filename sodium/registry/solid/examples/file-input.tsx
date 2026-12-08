import { createSignal } from "solid-js"
import {
  FileInput,
  FileInputDropzone,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
  formatFileSize,
} from "@/components/ui/file-input"

const sample = [new File(["Sample project brief"], "brief.txt", { type: "text/plain" })]

function Example(props: { multiple?: boolean; disabled?: boolean } = {}) {
  const [error, setError] = createSignal("")
  return (
    <div style={{ width: "min(100%, 22rem)", display: "grid", gap: "0.5rem" }}>
      <FileInput
        aria-label="Attachments"
        multiple={props.multiple ?? true}
        disabled={props.disabled}
        maxFiles={3}
        maxSize={5_000_000}
        defaultValue={sample}
        onValueChange={() => setError("")}
        onReject={() => setError("Could not add file. Check the file count and size.")}
      >
        <FileInputDropzone>
          <span data-sd-file-icon="" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M12 15V3m-4 4 4-4 4 4M4 15v5h16v-5" />
            </svg>
          </span>
          <strong>Add project files</strong>
          <span data-sd-file-hint="">Drag or paste files · Up to 5 MB each</span>
          <FileInputTrigger>Browse files</FileInputTrigger>
        </FileInputDropzone>
        <FileInputList aria-label="Attached files">
          <FileInputItem>
            {({ file }) => (
              <>
                <span>{file.name}</span>
                <span data-sd-file-hint="">{formatFileSize(file.size)}</span>
                <FileInputItemRemove aria-label={`Remove ${file.name}`}>×</FileInputItemRemove>
              </>
            )}
          </FileInputItem>
        </FileInputList>
      </FileInput>
      <span aria-live="polite" style={{ color: "var(--sd-danger)", "font-size": "var(--sd-text-xs)" }}>
        {error()}
      </span>
    </div>
  )
}

export { Example }
