"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"
import { Resizable, ResizablePanel, ResizableHandle } from "@/components/ui/resizable"
import { Tree, type TreeItemData } from "@/components/ui/tree"
import { Conversation } from "@/components/ui/conversation"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { StatusGlyph } from "@/components/ui/status-glyph"
import {
  diffText,
  fileChange,
  markEdited,
  settleFile,
  type WorkspaceMessage,
  type WorkspaceReply,
} from "@/lib/sodium-agent-workspace"
import "./block-layout.css"
import "./agent-dock.css"
import "./agent-workspace.css"

export type { WorkspaceMessage, WorkspaceReply } from "@/lib/sodium-agent-workspace"
export type AgentWorkspaceProps = {
  title?: string
  files?: TreeItemData[]
  fileText?: Record<string, string>
  defaultFile?: string
  defaultExpanded?: string[]
  initialDraft?: string
  initialMessages?: WorkspaceMessage[]
  onSend?: (message: string, file: string, files: Record<string, string>) => WorkspaceReply | Promise<WorkspaceReply>
  onFileChange?: (file: string, text: string) => void
}

type WorkspaceView = "files" | "preview" | "conversation"

export function AgentWorkspace(props: AgentWorkspaceProps = {}) {
  const [narrow, setNarrow] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 720px)").matches,
  )
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!root.current) return
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < 720))
    observer.observe(root.current)
    return () => observer.disconnect()
  }, [])
  const [selectedFile, setFile] = useState(() => props.defaultFile ?? "")
  const [view, setView] = useState<WorkspaceView>("conversation")
  const [draft, setDraft] = useState(() => props.initialDraft ?? "")
  const [messages, setMessages] = useState<WorkspaceMessage[]>(() => props.initialMessages ?? [])
  const [texts, setTexts] = useState<Record<string, string>>({})
  const [originals, setOriginals] = useState<Record<string, string>>({})

  const contents = useMemo(() => ({ ...props.fileText, ...texts }) as Record<string, string>, [props.fileText, texts])
  const file = Object.hasOwn(contents, selectedFile) ? selectedFile : (Object.keys(contents)[0] ?? "")
  const edited = Object.hasOwn(originals, file)
  const text = contents[file] ?? ""
  const original = edited ? originals[file] : text
  const lines = useMemo(() => diffText(original, text), [original, text])
  const items = useMemo(
    () => markEdited(props.files ?? [], (name) => Object.hasOwn(originals, name)),
    [props.files, originals],
  )
  const running = messages.at(-1)?.status === "running"

  function open(value: string) {
    setFile(value)
    setView("preview")
  }

  async function send() {
    const request = draft.trim()
    if (!props.onSend || !request || running) return
    const context = file
    const before = contents
    const id = messages.reduce((max, message) => Math.max(max, message.id), 0) + 1
    const finish = (patch: Partial<WorkspaceMessage>) =>
      setMessages((old) =>
        old.map((message) => (message.id === id ? { ...message, status: undefined, ...patch } : message)),
      )
    setMessages((old) => [...old, { id, request, file: context, reply: "", status: "running" }])
    setDraft("")
    try {
      const result = await props.onSend(request, context, before)
      const { reply, changes = {} } = typeof result === "string" ? { reply: result } : result
      const touched = Object.keys(changes).filter((name) => changes[name] !== before[name])
      setOriginals((old) => ({ ...Object.fromEntries(touched.map((name) => [name, before[name] ?? ""])), ...old }))
      setTexts((old) => ({ ...old, ...changes }))
      finish({ reply, changes: touched.map((name) => fileChange(name, before[name] ?? "", changes[name])) })
      if (touched.length && !touched.includes(context)) setFile(touched[0])
    } catch {
      finish({ status: "error" })
      setDraft((current) => current || request)
    }
  }

  function settle(name: string, status: "kept" | "undone") {
    const { [name]: before, ...rest } = originals
    if (before === undefined) return
    if (status === "undone") setTexts((old) => ({ ...old, [name]: before }))
    else props.onFileChange?.(name, contents[name])
    setOriginals(rest)
    setMessages((old) => settleFile(old, name, status))
    root.current?.querySelector<HTMLElement>("[data-block-workspace-text]")?.focus({ preventScroll: true })
  }

  const fileTree = (
    <div data-block-workspace-tree="">
      <Tree
        aria-label="Project files"
        items={items}
        value={file}
        onValueChange={(value) => {
          if (typeof value === "string" && Object.hasOwn(contents, value)) open(value)
        }}
        defaultExpanded={props.defaultExpanded}
        expandOnPress
      />
    </div>
  )
  const preview = (
    <div data-block-workspace-preview="">
      <header data-block-workspace-head="">
        <strong>{file}</strong>
        {edited ? (
          <div data-block-actions="">
            <Button variant="ghost" size="sm" onClick={() => settle(file, "undone")}>
              Undo
            </Button>
            <Button size="sm" onClick={() => settle(file, "kept")}>
              Keep changes
            </Button>
          </div>
        ) : null}
      </header>
      <div data-block-workspace-text="" role="region" aria-label={`${file} contents`} tabIndex={0}>
        {lines.map((line, index) => (
          <div key={index} data-block-workspace-line="" data-type={line.type}>
            <span aria-hidden="true">{line.number ?? "−"}</span>
            <span>
              {line.type !== "same" ? (
                <span data-block-workspace-sr="">{line.type === "add" ? "Added: " : "Removed: "}</span>
              ) : null}
              {line.text || " "}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
  const conversation = (
    <div data-block-conversation="">
      <Conversation label="Conversation">
        {messages.map((message) => (
          <div key={message.id} data-block-stack="">
            <div data-block-message="">{message.request}</div>
            <div data-block-response="">
              {message.status === "running" ? (
                <p data-block-workspace-wait="">
                  <StatusGlyph status="running" />
                  Reading the project
                </p>
              ) : null}
              {message.status === "error" ? (
                <p data-block-danger="">That didn’t work. Your message is back in the box.</p>
              ) : null}
              {message.reply ? <p>{message.reply}</p> : null}
              {message.changes?.length ? (
                <ul data-block-workspace-changes="" aria-label="Changed files">
                  {message.changes.map((change) => (
                    <li key={change.file}>
                      <button
                        type="button"
                        aria-label={`Open ${change.file}, ${change.status === "open" ? "changed" : change.status}`}
                        data-current={change.file === file ? "" : undefined}
                        onClick={() => open(change.file)}
                      >
                        <span>{change.file}</span>
                        {change.status === "open" ? (
                          <span>
                            <span data-block-success="">+{change.added}</span>{" "}
                            <span data-block-danger="">−{change.removed}</span>
                          </span>
                        ) : (
                          <span>{change.status === "kept" ? "Kept" : "Undone"}</span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        ))}
      </Conversation>

      <div data-block-dock="workspace">
        <Textarea
          aria-label="Message"
          value={draft}
          onValueChange={(value) => setDraft(value)}
          submitShortcut="enter"
          onSubmit={() => void send()}
          placeholder="Ask for a change…"
          rows={2}
        />
        <div data-block-dock-bar="">
          <span data-block-xs="" data-block-mono="">
            {file}
          </span>
          <Button
            size="icon"
            aria-label="Send message"
            title="Send message"
            disabled={!props.onSend || !draft.trim() || running}
            onClick={() => void send()}
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M8 12.5v-9M4.25 7.25 8 3.5l3.75 3.75" />
            </svg>
          </Button>
        </div>
      </div>
    </div>
  )
  const waiting = Object.keys(originals).length

  return (
    <section ref={root} data-sodium-block="agent-workspace" data-block-shell="" aria-label="Agent workspace">
      <header data-block-topbar="">
        <h2>{props.title ?? "Project workspace"}</h2>
        {waiting ? (
          <span data-block-xs="" role="status">
            {waiting === 1 ? "1 file to check" : `${waiting} files to check`}
          </span>
        ) : null}
      </header>

      {narrow ? (
        <Tabs value={view} onValueChange={(value) => setView(value as WorkspaceView)} data-block-workspace-mobile="">
          <TabsList aria-label="Workspace view" variant="underline">
            <TabsTab value="files">Files</TabsTab>
            <TabsTab value="preview">Document</TabsTab>
            <TabsTab value="conversation">Chat</TabsTab>
          </TabsList>
          <TabsPanel value="files" keepMounted>
            {fileTree}
          </TabsPanel>
          <TabsPanel value="preview" keepMounted>
            {preview}
          </TabsPanel>
          <TabsPanel value="conversation" keepMounted>
            {conversation}
          </TabsPanel>
        </Tabs>
      ) : (
        <Resizable orientation="horizontal" aria-label="Workspace layout" data-block-workspace="">
          <ResizablePanel defaultSize={20} minSize={16}>
            {fileTree}
          </ResizablePanel>
          <ResizableHandle aria-label="Resize file list" />
          <ResizablePanel defaultSize={45} minSize={28}>
            {preview}
          </ResizablePanel>
          <ResizableHandle aria-label="Resize conversation" />
          <ResizablePanel defaultSize={35} minSize={28}>
            {conversation}
          </ResizablePanel>
        </Resizable>
      )}
    </section>
  )
}
