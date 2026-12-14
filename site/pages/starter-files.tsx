import { createEffect, createMemo, createSignal, For, Show } from "solid-js"
import { Button } from "@/components/ui/button"
import { CodeBlock } from "@/components/ui/code-block"
import { Input, InputClear, InputGroup } from "@/components/ui/input"
import { Toggle } from "@/components/ui/toggle"
import { Tree, treeFromPaths } from "@/components/ui/tree"
import { downloadText } from "@/lib/sodium-download-text"
import type { Starter } from "../lib/starter"
import { starterContents } from "../lib/starter-archive"
import { CopyButton } from "../lib/copy"
import "./starter-files.css"

function parentFolders(path: string) {
  const result: string[] = []
  for (let i = path.indexOf("/"); i !== -1; i = path.indexOf("/", i + 1)) result.push(path.slice(0, i))
  return result
}

function FileBrowser(props: { files: Map<string, string>; initial: string }) {
  const [path, setPath] = createSignal(() => props.initial)
  const [expanded, setExpanded] = createSignal(() => parentFolders(props.initial))
  const [query, setQuery] = createSignal("")
  const [wrap, setWrap] = createSignal(false)
  const paths = createMemo(() => [...props.files.keys()].sort())
  const hierarchy = createMemo(() => treeFromPaths(paths()))
  const searching = () => Boolean(query().trim())
  const matches = createMemo(() => {
    if (!searching()) return paths()
    const parts = query().toLowerCase().trim().split(/\s+/)
    return paths().filter((name) => parts.every((part) => name.toLowerCase().includes(part)))
  })
  const entries = createMemo(() => (searching() ? matches().map((value) => ({ value, label: value })) : hierarchy()))
  let tree!: HTMLDivElement
  createEffect(
    () => [path(), query()] as const,
    ([, query], previous) => {
      if (query.trim() && previous?.[1] !== query) tree.scrollTop = 0
      else tree.querySelector("[data-slot=tree-label][data-current]")?.scrollIntoView({ block: "nearest" })
    },
  )
  return (
    <div class="project-browser">
      <div class="project-navigator">
        <div class="project-filter">
          <InputGroup>
            <Input
              type="search"
              placeholder="Find a file…"
              aria-label="Find a file"
              value={query()}
              onValueChange={(value) => {
                setQuery(value)
                if (!value.trim()) setExpanded((open) => [...new Set([...open, ...parentFolders(path())])])
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.isComposing || !searching() || !matches().length) return
                event.preventDefault()
                setPath(matches()[0])
              }}
            />
            <InputClear aria-label="Clear file search" />
          </InputGroup>
          <span role="status">
            {matches().length} {matches().length === 1 ? "file" : "files"}
          </span>
        </div>
        <div class="project-tree" ref={tree}>
          <Show when={matches().length} fallback={<p>No matching files.</p>}>
            <Tree
              aria-label="Project files"
              items={entries()}
              expanded={expanded()}
              onExpandedChange={setExpanded}
              current={path()}
              value={path()}
              onValueChange={(value) => {
                if (value && props.files.has(value)) setPath(value)
              }}
            />
          </Show>
        </div>
      </div>
      <div class="project-source">
        <For each={[path()]}>
          {(file) => (
            <CodeBlock
              filename={file}
              code={props.files.get(file)!}
              language={file.split(".").at(-1)}
              lineNumbers
              wrap={wrap()}
            />
          )}
        </For>
        <div class="project-file-actions">
          <Toggle size="sm" pressed={wrap()} onPressedChange={setWrap} aria-label="Wrap lines">
            Wrap
          </Toggle>
          <CopyButton label="Copy path" text={path} />
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadText(path().split("/").at(-1)!, props.files.get(path())!, "text/plain;charset=utf-8")
            }
          >
            Download file
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function StarterFiles(props: { starter: Starter }) {
  const [files, setFiles] = createSignal<Map<string, string>>()
  const [failure, setFailure] = createSignal("")
  const [attempt, setAttempt] = createSignal(0)
  createEffect(
    () => [props.starter, attempt()] as const,
    ([starter]) => {
      let stale = false
      setFiles(undefined)
      setFailure("")
      starterContents(starter).then(
        (contents) => {
          if (!stale) setFiles(contents)
        },
        (error) => {
          if (!stale) setFailure(error instanceof Error ? error.message : "Couldn’t load the files.")
        },
      )
      return () => {
        stale = true
      }
    },
  )
  return (
    <Show
      when={files()}
      fallback={
        <div class="starter-files-status" role="status">
          <Show when={failure()} fallback="Loading files…">
            {failure()}
            <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>
              Retry
            </Button>
          </Show>
        </div>
      }
    >
      {(contents) => (
        <FileBrowser
          files={contents()}
          initial={props.starter.page ? "src/sodium-page.tsx" : "src/examples/" + props.starter.show + ".tsx"}
        />
      )}
    </Show>
  )
}
