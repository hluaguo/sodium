"use client"
import { useEffect, useRef, useState } from "react"
import type { CSSProperties } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FileInput, FileInputDropzone, FileInputTrigger } from "@/components/ui/file-input"
import {
  documentFields,
  flaggedField,
  invalidFields,
  nextToCheck,
  pageFocus,
  readDocument,
  validField,
  type DocumentPage,
  type DocumentRecord,
  type FieldName,
} from "@/lib/sodium-document-processing-desk"
import { downloadText } from "@/lib/sodium-download-text"
import "./block-layout.css"
import "./document-processing-desk.css"

export type { DocumentPage, DocumentRecord } from "@/lib/sodium-document-processing-desk"

export type DocumentProcessingDeskProps = {
  title?: string
  initialDocuments?: DocumentRecord[]
  onExtract?: (file: File) => Promise<Omit<DocumentRecord, "id">>
  onValidate?: (record: DocumentRecord) => void
}

function DocumentSheet({
  name,
  page,
  notes,
  field,
  onPick,
}: {
  name: string
  page: DocumentPage
  notes: DocumentRecord["notes"]
  field: FieldName | null
  onPick: (field: FieldName) => void
}) {
  return (
    <div
      data-block-document=""
      data-focused={field && page.regions?.[field] ? "" : undefined}
      style={pageFocus(page, field) as CSSProperties}
    >
      <svg data-block-document-page="" viewBox={`0 0 ${page.width} ${page.height}`} role="img" aria-label={name}>
        {page.image ? <image href={page.image} width={page.width} height={page.height} /> : null}
        {page.rules?.map((rule, index) => (
          <path key={index} data-block-document-rule="" d={`M${rule.x} ${rule.y}h${rule.width}`} />
        ))}
        {documentFields.map(({ key }) => {
          const region = page.regions?.[key]
          return region ? (
            <rect
              key={key}
              data-block-document-region={key}
              data-current={field === key ? "" : undefined}
              data-flagged={notes?.[key] ? "" : undefined}
              x={region.x}
              y={region.y}
              width={region.width}
              height={region.height}
              rx="4"
              onClick={() => onPick(key)}
            />
          ) : null
        })}
        {page.text?.map((line, index) => (
          <text
            key={index}
            x={line.x}
            y={line.y}
            fontSize={line.size ?? 11}
            fontWeight={line.bold ? 600 : 400}
            textAnchor={line.end ? "end" : "start"}
            data-muted={line.muted ? "" : undefined}
          >
            {line.text}
          </text>
        ))}
        {page.stamp ? (
          <g
            data-block-document-stamp=""
            transform={`translate(${page.stamp.x} ${page.stamp.y}) rotate(${page.stamp.rotate ?? 0})`}
          >
            <rect x="-62" y="-24" width="124" height="48" rx="6" />
            {page.stamp.lines.map((line, index) => (
              <text key={index} y={index * 18 - 3} textAnchor="middle">
                {line}
              </text>
            ))}
          </g>
        ) : null}
      </svg>
    </div>
  )
}

export function DocumentProcessingDesk(props: DocumentProcessingDeskProps = {}) {
  const [items, setItems] = useState(() => props.initialDocuments ?? [])
  const [selected, setSelected] = useState("")
  const [field, setField] = useState<FieldName | null>(null)
  const [tried, setTried] = useState("")
  const [uploaded, setUploaded] = useState<File[]>([])
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const counter = useRef(0)
  const images = useRef<string[]>([])
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    const created = images.current
    return () => created.forEach((image) => URL.revokeObjectURL(image))
  }, [])

  const current = items.find((item) => item.id === selected) ?? items[0]
  const checked = items.filter((item) => item.validated).length
  const next = nextToCheck(items, current?.id ?? "")
  const invalid = (key: FieldName) => !!current && tried === current.id && !validField(key, current.fields[key])

  const focusField = (key: FieldName) =>
    root.current?.querySelector<HTMLElement>(`[data-block-source="${key}"] input`)?.focus()

  function select(id: string) {
    setSelected(id)
    setField(flaggedField(items.find((item) => item.id === id)))
    setTried("")
    setError("")
  }

  function edit(key: FieldName, value: string) {
    const id = current?.id
    setItems((old) =>
      old.map((record) =>
        record.id === id
          ? {
              ...record,
              validated: false,
              fields: { ...record.fields, [key]: value },
              notes: { ...record.notes, [key]: undefined },
            }
          : record,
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
    } while (items.some((item) => item.id === id))
    try {
      const result = await (props.onExtract ?? readDocument)(file)
      if (!props.onExtract && result.page?.image) images.current.push(result.page.image)
      setItems((old) => [...old, { ...result, id, validated: false }])
      select(id)
    } catch {
      setError("Couldn’t read that file. Try a PDF, a photo or a text file.")
    } finally {
      setBusy(false)
      setUploaded([])
    }
  }

  function validate() {
    if (!current) return
    const [first] = invalidFields(current.fields)
    setTried(current.id)
    if (first) {
      focusField(first)
      return
    }
    const saved = { ...current, notes: undefined, validated: true }
    props.onValidate?.(saved)
    setItems((old) => old.map((item) => (item.id === saved.id ? saved : item)))
    setField(null)
    setError("")
  }

  function exportRecord() {
    if (current?.validated) {
      downloadText(
        current.name.replace(/\.[^.]+$/, "") + ".json",
        JSON.stringify(current.fields, null, 2),
        "application/json",
      )
    }
  }

  return (
    <section
      ref={root}
      data-sodium-block="document-processing-desk"
      data-block-shell=""
      aria-label="Document processing desk"
    >
      <header data-block-topbar="">
        <div data-block-title-group="">
          <h2>{props.title ?? "Document review"}</h2>
          <span data-block-xs="">{`${checked} of ${items.length} checked`}</span>
        </div>
        <FileInput
          aria-label="Add document"
          accept={[".pdf", "image/*", "text/plain"]}
          value={uploaded}
          disabled={busy}
          onValueChange={load}
          maxSize={10_000_000}
          onReject={() => setError("Choose a PDF, a photo or a text file under 10 MB.")}
        >
          <FileInputDropzone>
            <FileInputTrigger>{busy ? "Reading…" : "Add document"}</FileInputTrigger>
          </FileInputDropzone>
        </FileInput>
      </header>

      {items.length ? (
        <div data-block-tabs="">
          {items.map((item) => (
            <Button
              key={item.id}
              variant="ghost"
              aria-label={`Select ${item.name}, ${item.validated ? "checked" : "to check"}`}
              aria-current={current?.id === item.id ? "true" : undefined}
              data-current={current?.id === item.id ? "" : undefined}
              onClick={() => select(item.id)}
            >
              <span data-block-dot={item.validated ? "success" : "warning"} aria-hidden="true" />
              <span>{item.name}</span>
            </Button>
          ))}
        </div>
      ) : null}

      {error ? (
        <p role="alert" data-block-danger="" data-block-document-error="">
          {error}
        </p>
      ) : null}

      {current ? (
        <div data-block-split="">
          <div data-block-pane="rail-start">
            {current.page ? (
              <DocumentSheet
                name={current.name}
                page={current.page}
                notes={current.notes}
                field={field}
                onPick={focusField}
              />
            ) : (
              <pre data-block-pre="">{current.text}</pre>
            )}
          </div>

          <div data-block-pane="">
            <div data-block-inspector="">
              <div data-block-field-grid="">
                {documentFields.map((item) => (
                  <div
                    key={item.key}
                    data-block-field=""
                    data-block-source={item.key}
                    data-flagged={current.notes?.[item.key] ? "" : undefined}
                  >
                    <span data-block-document-label="" aria-hidden="true">
                      {item.label}
                    </span>
                    <Input
                      aria-label={item.label}
                      aria-invalid={invalid(item.key) ? "true" : undefined}
                      inputMode={item.key === "total" ? "decimal" : undefined}
                      value={current.fields[item.key]}
                      onValueChange={(value) => edit(item.key, value)}
                      onFocus={() => setField(item.key)}
                      onBlur={() => setField(null)}
                    />
                    {invalid(item.key) ? (
                      <p role="alert" data-block-xs="" data-block-danger="">
                        {item.error}
                      </p>
                    ) : current.notes?.[item.key] ? (
                      <p data-block-document-note="">{current.notes[item.key]}</p>
                    ) : null}
                  </div>
                ))}
              </div>

              {current.validated ? (
                <p role="status" data-block-document-done="">
                  {next ? "Checked and ready to export." : "Everything is checked and ready to export."}
                </p>
              ) : null}

              <div data-block-actions="">
                {current.validated ? (
                  <>
                    <Button variant="outline" size="sm" onClick={exportRecord}>
                      Export JSON
                    </Button>
                    {next ? (
                      <Button size="sm" onClick={() => select(next.id)}>
                        Next document
                      </Button>
                    ) : null}
                  </>
                ) : (
                  <Button size="sm" onClick={validate}>
                    Validate document
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <p data-block-document-empty="">Add a PDF, a photo or a text file to check it.</p>
      )}
    </section>
  )
}
