"use client"
import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FileInput, FileInputDropzone, FileInputTrigger } from "@/components/ui/file-input"
import { validFields, type DocumentRecord, type FieldValues } from "@/lib/sodium-document-processing-desk"
import { downloadText } from "@/lib/sodium-download-text"
import "./block-layout.css"
import "./document-processing-desk.css"

export type { DocumentRecord } from "@/lib/sodium-document-processing-desk"

function useBlockState<T>(initial: () => T) {
  const [value, set] = useState(initial)
  return [() => value, set] as const
}

export type DocumentProcessingDeskProps = {
  initialDocuments?: DocumentRecord[]
  onExtract?: (file: File) => Promise<Omit<DocumentRecord, "id">>
  onValidate?: (record: DocumentRecord) => void
}

const pairFields = [
  { key: "reference", label: "Invoice number" },
  { key: "date", label: "Invoice date" },
] as const

const fullFields = [
  { key: "vendor", label: "Vendor" },
  { key: "total", label: "Total amount" },
] as const

export function DocumentProcessingDesk(props: DocumentProcessingDeskProps = {}) {
  const [items, setItems] = useBlockState(() => props.initialDocuments ?? [])
  const [selected, setSelected] = useBlockState(() => "")
  const [uploaded, setUploaded] = useBlockState<File[]>(() => [])
  const [error, setError] = useBlockState(() => "")
  const [busy, setBusy] = useBlockState(() => false)
  const counter = useRef(0)

  const current = () => items().find((item) => item.id === selected()) ?? items()[0]
  const validatedCount = () => items().filter((item) => item.validated).length

  function edit(key: keyof FieldValues, value: string) {
    const id = current()?.id
    setItems((old) =>
      old.map((record) =>
        record.id === id ? { ...record, validated: false, fields: { ...record.fields, [key]: value } } : record,
      ),
    )
    setError("")
  }

  async function load(files: File[]) {
    setUploaded(files)
    const file = files[0]
    if (!file) return
    setBusy(true)
    setError("")
    let id: string
    do {
      id = "upload-" + ++counter.current
    } while (items().some((item) => item.id === id))
    try {
      const result = props.onExtract
        ? await props.onExtract(file)
        : {
            name: file.name,
            text: "Uploaded document — enter the fields manually or connect an extraction service.",
            fields: { reference: "", vendor: "", date: "", total: "" },
            validated: false,
          }
      setItems((old) => [...old, { ...result, id, validated: false }])
      setSelected(id)
    } catch {
      setError("Could not read the document. Try again.")
    } finally {
      setBusy(false)
      setUploaded([])
    }
  }

  function validate() {
    const record = current()
    if (!record) return
    if (!validFields(record.fields)) {
      setError("Complete all fields with a valid date and nonnegative amount.")
      return
    }
    const saved = { ...record, validated: true }
    props.onValidate?.(saved)
    setItems((old) => old.map((item) => (item.id === saved.id ? saved : item)))
    setError("")
  }

  function exportRecord() {
    const record = current()
    if (record?.validated) {
      downloadText(
        record.name.replace(/\.[^.]+$/, "") + ".json",
        JSON.stringify(record.fields, null, 2),
        "application/json",
      )
    }
  }

  return (
    <section data-sodium-block="document-processing-desk" data-block-shell="" aria-label="Document processing desk">
      <header data-block-topbar="">
        <div data-block-title-group="">
          <h2>Document review</h2>
          <span data-block-mono="" data-block-xs="">{`${validatedCount()}/${items().length} validated`}</span>
        </div>
        <FileInput
          aria-label="Add document"
          accept={[".pdf", "image/*", "text/plain"]}
          value={uploaded()}
          disabled={busy()}
          onValueChange={load}
          maxSize={10_000_000}
          onReject={() => setError("Choose a supported file under 10 MB.")}
        >
          <FileInputDropzone>
            <FileInputTrigger>{busy() ? "Reading…" : "Add document"}</FileInputTrigger>
          </FileInputDropzone>
        </FileInput>
      </header>

      <div data-block-tabs="">
        {items().map((item) => (
          <Button
            key={item.id}
            variant="ghost"
            aria-label={`Select ${item.name}, ${item.validated ? "validated" : "needs validation"}`}
            aria-current={current()?.id === item.id ? "true" : undefined}
            data-current={current()?.id === item.id ? "" : undefined}
            onClick={() => {
              setSelected(item.id)
              setError("")
            }}
          >
            <span data-block-dot={item.validated ? "success" : "warning"} aria-hidden="true" />
            <span>{item.name}</span>
          </Button>
        ))}
      </div>

      <div data-block-split="">
        <div data-block-pane="rail-start">
          {current() ? (
            <pre data-block-pre="">{current()!.text}</pre>
          ) : (
            <p data-block-muted="">No document selected.</p>
          )}
        </div>

        <div data-block-pane="">
          {current() ? (
            <div data-block-inspector="">
              <div data-block-field-grid="">
                {pairFields.map((field) => (
                  <div key={field.key} data-block-field="">
                    <label>{field.label}</label>
                    <Input
                      aria-label={field.label}
                      value={current()!.fields[field.key]}
                      onValueChange={(value) => edit(field.key, value)}
                    />
                  </div>
                ))}
              </div>

              {fullFields.map((field) => (
                <div key={field.key} data-block-field="">
                  <label>{field.label}</label>
                  <Input
                    aria-label={field.label}
                    value={current()!.fields[field.key]}
                    onValueChange={(value) => edit(field.key, value)}
                  />
                </div>
              ))}

              {error() ? (
                <div data-block-note="danger">
                  <p role="alert" data-block-danger="">
                    {error()}
                  </p>
                </div>
              ) : null}

              {current()!.validated ? (
                <div data-block-note="success">
                  <p role="status" data-block-success="">
                    Document validated.
                  </p>
                </div>
              ) : null}

              <div data-block-actions="">
                <Button variant="outline" size="sm" disabled={!current()!.validated} onClick={exportRecord}>
                  Export JSON
                </Button>
                <Button size="sm" onClick={validate} disabled={current()!.validated}>
                  Validate document
                </Button>
              </div>
            </div>
          ) : (
            <p data-block-muted="">Add a document to review.</p>
          )}
        </div>
      </div>
    </section>
  )
}
