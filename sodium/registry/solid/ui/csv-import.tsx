import { createMemo, createSignal, For, Repeat, Show } from "solid-js"
import {
  csvLimits,
  datasetSize,
  readDataset,
  separatorKey,
  separators,
  type CsvImportProps,
} from "@/lib/sodium-csv-import"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { FileInput, FileInputDropzone, FileInputTrigger } from "./file-input"
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select"
import { Textarea } from "./textarea"
import "./csv-import.css"

export type { CsvDataset, CsvImportProps } from "@/lib/sodium-csv-import"

export function CsvImport(props: CsvImportProps) {
  const [text, setText] = createSignal(() => props.defaultValue ?? "")
  const [name, setName] = createSignal(() => props.defaultName ?? "")
  const [header, setHeader] = createSignal(() => props.defaultHeader ?? true)
  const [separator, setSeparator] = createSignal<string>(() => separatorKey(props.defaultDelimiter))
  const [files, setFiles] = createSignal<File[]>([])
  const [error, setError] = createSignal("")
  const [result, setResult] = createSignal<{ message: string; failed: boolean }>()
  const [saving, setSaving] = createSignal(false)
  const busy = () => saving() || files().length > 0
  const parsed = createMemo(() => readDataset(text(), name(), header(), separator()))
  const issue = () => error() || parsed().error

  function edit(next: string) {
    setText(next)
    setResult(undefined)
    setError("")
    if (!next) setName("")
  }

  async function read(next: File[]) {
    const file = next[0]
    if (!file || busy()) return
    setFiles(next)
    setError("")
    setResult(undefined)
    try {
      const contents = await file.text()
      edit(contents)
      setName(file.name)
      if (!contents.trim()) setError("This file is empty. Choose another file or paste some data.")
    } catch {
      setError("Could not read this file. Choose another file or paste the contents.")
    } finally {
      setFiles([])
    }
  }

  async function submit() {
    const data = parsed().dataset
    if (!data || busy() || issue()) return
    setSaving(true)
    setResult(undefined)
    try {
      await props.onImport(data)
      setResult({ message: "Imported " + datasetSize(data), failed: false })
    } catch (error) {
      setResult({
        message: error instanceof Error && error.message ? error.message : "Import failed. Try again.",
        failed: true,
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section data-slot="csv-import" data-sodium-block="" aria-label={props.title ?? "Import data"}>
      <header data-slot="csv-import-header">
        <h2 data-slot="csv-import-title">{props.title ?? "Import data"}</h2>
        <Button variant="ghost" size="sm" onClick={() => edit("")} disabled={busy() || !(text() || error())}>
          Clear
        </Button>
      </header>
      <FileInput
        aria-label="CSV file"
        accept={[".csv", ".tsv", ".txt"]}
        maxSize={csvLimits.bytes}
        value={files()}
        disabled={busy()}
        onValueChange={read}
        onReject={() => {
          setResult(undefined)
          setError("Choose a CSV, TSV or TXT file up to 2 MB.")
        }}
      >
        <FileInputDropzone>
          <span>{files().length ? "Reading file…" : name() || "Drop a CSV or TSV · 2 MB max"}</span>
          <FileInputTrigger>Browse files</FileInputTrigger>
        </FileInputDropzone>
      </FileInput>
      <Textarea
        aria-label="Delimited text"
        placeholder="Or paste rows from a spreadsheet"
        rows={5}
        value={text()}
        autosize={false}
        onValueChange={edit}
        aria-invalid={parsed().error ? "true" : undefined}
        disabled={busy()}
        spellcheck="false"
      />
      <div data-slot="csv-import-options">
        <label>
          <Checkbox
            checked={header()}
            disabled={busy()}
            onCheckedChange={(next) => {
              setHeader(next === true)
              setResult(undefined)
            }}
          />
          First row is a header
        </label>
        <div data-sd-csv-separator="">
          <span>Separator</span>
          <Select
            items={[...separators]}
            value={separator()}
            disabled={busy()}
            onValueChange={(value) => {
              if (typeof value === "string") {
                setSeparator(value)
                setResult(undefined)
              }
            }}
          >
            <SelectTrigger aria-label="Separator" />
            <SelectContent>
              <For each={separators}>{(item) => <SelectItem value={item.value}>{item.label}</SelectItem>}</For>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Show when={!issue() && parsed().dataset}>
        {(data) => (
          <div data-slot="csv-import-preview" role="region" aria-label="First three rows" tabindex={0}>
            <table aria-label="Import preview">
              <thead>
                <tr>
                  <For each={data().columns}>{(label) => <th scope="col">{label}</th>}</For>
                </tr>
              </thead>
              <tbody>
                <Repeat count={Math.min(data().rows.length, 3)}>
                  {(row) => (
                    <tr>
                      <Repeat count={data().columns.length}>{(column) => <td>{data().rows[row][column]}</td>}</Repeat>
                    </tr>
                  )}
                </Repeat>
              </tbody>
            </table>
          </div>
        )}
      </Show>
      <footer data-slot="csv-import-footer">
        <div role="status" aria-atomic="true" data-error={issue() || result()?.failed ? "" : undefined}>
          {issue() ||
            result()?.message ||
            (parsed().dataset
              ? datasetSize(parsed().dataset!) + " · " + parsed().separatorLabel
              : "Paste text or choose a file.")}
          <Show when={!issue() && parsed().renamed}>
            <span>
              Adjusted {parsed().renamed} column {parsed().renamed === 1 ? "name" : "names"}.
            </span>
          </Show>
        </div>
        <Button disabled={busy() || !!issue() || !parsed().dataset} onClick={submit}>
          Import rows
        </Button>
      </footer>
    </section>
  )
}
