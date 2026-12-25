import { createSignal, For, onSettled, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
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

function DocumentSheet(props: {
  name: string
  page: DocumentPage
  notes: DocumentRecord["notes"]
  field: FieldName | null
  onPick: (field: FieldName) => void
}) {
  return (
    <div
      data-block-document=""
      data-focused={props.field && props.page.regions?.[props.field] ? "" : undefined}
      style={pageFocus(props.page, props.field) as JSX.CSSProperties}
    >
      <svg
        data-block-document-page=""
        viewBox={`0 0 ${props.page.width} ${props.page.height}`}
        role="img"
        aria-label={props.name}
      >
        <Show when={props.page.image}>
          <image href={props.page.image} width={props.page.width} height={props.page.height} />
        </Show>
        <For each={props.page.rules ?? []} keyed={false}>
          {(rule) => <path data-block-document-rule="" d={`M${rule().x} ${rule().y}h${rule().width}`} />}
        </For>
        <For each={documentFields}>
          {(field) => (
            <Show when={props.page.regions?.[field.key]}>
              {(region) => (
                <rect
                  data-block-document-region={field.key}
                  data-current={props.field === field.key ? "" : undefined}
                  data-flagged={props.notes?.[field.key] ? "" : undefined}
                  x={region().x}
                  y={region().y}
                  width={region().width}
                  height={region().height}
                  rx="4"
                  onClick={() => props.onPick(field.key)}
                />
              )}
            </Show>
          )}
        </For>
        <For each={props.page.text ?? []} keyed={false}>
          {(line) => (
            <text
              x={line().x}
              y={line().y}
              font-size={String(line().size ?? 11)}
              font-weight={line().bold ? 600 : 400}
              text-anchor={line().end ? "end" : "start"}
              data-muted={line().muted ? "" : undefined}
            >
              {line().text}
            </text>
          )}
        </For>
        <Show when={props.page.stamp}>
          {(stamp) => (
            <g
              data-block-document-stamp=""
              transform={`translate(${stamp().x} ${stamp().y}) rotate(${stamp().rotate ?? 0})`}
            >
              <rect x="-62" y="-24" width="124" height="48" rx="6" />
              <For each={stamp().lines} keyed={false}>
                {(line, index) => (
                  <text y={index * 18 - 3} text-anchor="middle">
                    {line()}
                  </text>
                )}
              </For>
            </g>
          )}
        </Show>
      </svg>
    </div>
  )
}

export function DocumentProcessingDesk(props: DocumentProcessingDeskProps = {}) {
  const [items, setItems] = createSignal(() => props.initialDocuments ?? [])
  const [selected, setSelected] = createSignal(() => "")
  const [field, setField] = createSignal<FieldName | null>(null)
  const [tried, setTried] = createSignal(() => "")
  const [uploaded, setUploaded] = createSignal<File[]>(() => [])
  const [error, setError] = createSignal(() => "")
  const [busy, setBusy] = createSignal(() => false)
  const counter = { current: 0 }
  const images = { current: [] as string[] }
  let root: HTMLElement | undefined
  onSettled(() => () => images.current.forEach((image) => URL.revokeObjectURL(image)))

  const current = () => items().find((item) => item.id === selected()) ?? items()[0]
  const checked = () => items().filter((item) => item.validated).length
  const next = () => nextToCheck(items(), current()?.id ?? "")
  const invalid = (key: FieldName) =>
    !!current() && tried() === current()!.id && !validField(key, current()!.fields[key])

  const focusField = (key: FieldName) => root?.querySelector<HTMLElement>(`[data-block-source="${key}"] input`)?.focus()

  function select(id: string) {
    setSelected(id)
    setField(flaggedField(items().find((item) => item.id === id)))
    setTried("")
    setError("")
  }

  function edit(key: FieldName, value: string) {
    const id = current()?.id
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
    } while (items().some((item) => item.id === id))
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
    const record = current()
    if (!record) return
    const [first] = invalidFields(record.fields)
    setTried(record.id)
    if (first) {
      focusField(first)
      return
    }
    const saved = { ...record, notes: undefined, validated: true }
    props.onValidate?.(saved)
    setItems((old) => old.map((item) => (item.id === saved.id ? saved : item)))
    setField(null)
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
    <section
      ref={root}
      data-sodium-block="document-processing-desk"
      data-block-shell=""
      aria-label="Document processing desk"
    >
      <header data-block-topbar="">
        <div data-block-title-group="">
          <h2>{props.title ?? "Document review"}</h2>
          <span data-block-xs="">{`${checked()} of ${items().length} checked`}</span>
        </div>
        <FileInput
          aria-label="Add document"
          accept={[".pdf", "image/*", "text/plain"]}
          value={uploaded()}
          disabled={busy()}
          onValueChange={load}
          maxSize={10_000_000}
          onReject={() => setError("Choose a PDF, a photo or a text file under 10 MB.")}
        >
          <FileInputDropzone>
            <FileInputTrigger>{busy() ? "Reading…" : "Add document"}</FileInputTrigger>
          </FileInputDropzone>
        </FileInput>
      </header>

      <Show when={items().length}>
        <div data-block-tabs="">
          <For each={items()} keyed={(item) => item.id}>
            {(item) => (
              <Button
                variant="ghost"
                aria-label={`Select ${item().name}, ${item().validated ? "checked" : "to check"}`}
                aria-current={current()?.id === item().id ? "true" : undefined}
                data-current={current()?.id === item().id ? "" : undefined}
                onClick={() => select(item().id)}
              >
                <span data-block-dot={item().validated ? "success" : "warning"} aria-hidden="true" />
                <span>{item().name}</span>
              </Button>
            )}
          </For>
        </div>
      </Show>

      <Show when={error()}>
        <p role="alert" data-block-danger="" data-block-document-error="">
          {error()}
        </p>
      </Show>

      <Show
        when={current()}
        fallback={<p data-block-document-empty="">Add a PDF, a photo or a text file to check it.</p>}
      >
        {(record) => (
          <div data-block-split="">
            <div data-block-pane="rail-start">
              <Show when={record().page} fallback={<pre data-block-pre="">{record().text}</pre>}>
                {(page) => (
                  <DocumentSheet
                    name={record().name}
                    page={page()}
                    notes={record().notes}
                    field={field()}
                    onPick={focusField}
                  />
                )}
              </Show>
            </div>

            <div data-block-pane="">
              <div data-block-inspector="">
                <div data-block-field-grid="">
                  <For each={documentFields}>
                    {(item) => (
                      <div
                        data-block-field=""
                        data-block-source={item.key}
                        data-flagged={record().notes?.[item.key] ? "" : undefined}
                      >
                        <span data-block-document-label="" aria-hidden="true">
                          {item.label}
                        </span>
                        <Input
                          aria-label={item.label}
                          aria-invalid={invalid(item.key) ? "true" : undefined}
                          inputmode={item.key === "total" ? "decimal" : undefined}
                          value={record().fields[item.key]}
                          onValueChange={(value) => edit(item.key, value)}
                          onFocus={() => setField(item.key)}
                          onBlur={() => setField(null)}
                        />
                        <Show
                          when={invalid(item.key)}
                          fallback={
                            <Show when={record().notes?.[item.key]}>
                              <p data-block-document-note="">{record().notes?.[item.key]}</p>
                            </Show>
                          }
                        >
                          <p role="alert" data-block-xs="" data-block-danger="">
                            {item.error}
                          </p>
                        </Show>
                      </div>
                    )}
                  </For>
                </div>

                <Show when={record().validated}>
                  <p role="status" data-block-document-done="">
                    {next() ? "Checked and ready to export." : "Everything is checked and ready to export."}
                  </p>
                </Show>

                <div data-block-actions="">
                  <Show
                    when={record().validated}
                    fallback={
                      <Button size="sm" onClick={validate}>
                        Validate document
                      </Button>
                    }
                  >
                    <Button variant="outline" size="sm" onClick={exportRecord}>
                      Export JSON
                    </Button>
                    <Show when={next()}>
                      {(document) => (
                        <Button size="sm" onClick={() => select(document().id)}>
                          Next document
                        </Button>
                      )}
                    </Show>
                  </Show>
                </div>
              </div>
            </div>
          </div>
        )}
      </Show>
    </section>
  )
}
