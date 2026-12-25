import { createMemo, createSignal, For, Show, onSettled } from "solid-js"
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
  const [narrow, setNarrow] = createSignal(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 720px)").matches,
  )
  let root: HTMLElement | undefined
  onSettled(() => {
    if (!root) return
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < 720))
    observer.observe(root)
    return () => observer.disconnect()
  })
  const [selectedFile, setFile] = createSignal(() => props.defaultFile ?? "")
  const [view, setView] = createSignal<WorkspaceView>("conversation")
  const [draft, setDraft] = createSignal(() => props.initialDraft ?? "")
  const [messages, setMessages] = createSignal<WorkspaceMessage[]>(() => props.initialMessages ?? [])
  const [texts, setTexts] = createSignal<Record<string, string>>({})
  const [originals, setOriginals] = createSignal<Record<string, string>>({})

  const contents = createMemo(() => ({ ...props.fileText, ...texts() }) as Record<string, string>)
  const file = () => (Object.hasOwn(contents(), selectedFile()) ? selectedFile() : (Object.keys(contents())[0] ?? ""))
  const edited = (name: string) => Object.hasOwn(originals(), name)
  const lines = createMemo(() => {
    const text = contents()[file()] ?? ""
    return diffText(edited(file()) ? originals()[file()] : text, text)
  })
  const items = createMemo(() => markEdited(props.files ?? [], edited))
  const running = () => messages().at(-1)?.status === "running"

  function open(value: string) {
    setFile(value)
    setView("preview")
  }

  async function send() {
    const request = draft().trim()
    if (!props.onSend || !request || running()) return
    const context = file()
    const before = contents()
    const id = messages().reduce((max, message) => Math.max(max, message.id), 0) + 1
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
    const { [name]: before, ...rest } = originals()
    if (before === undefined) return
    if (status === "undone") setTexts((old) => ({ ...old, [name]: before }))
    else props.onFileChange?.(name, contents()[name])
    setOriginals(rest)
    setMessages((old) => settleFile(old, name, status))
    root?.querySelector<HTMLElement>("[data-block-workspace-text]")?.focus({ preventScroll: true })
  }

  const FileTree = () => (
    <div data-block-workspace-tree="">
      <Tree
        aria-label="Project files"
        items={items()}
        value={file()}
        onValueChange={(value) => {
          if (typeof value === "string" && Object.hasOwn(contents(), value)) open(value)
        }}
        defaultExpanded={props.defaultExpanded}
        expandOnPress
      />
    </div>
  )
  const Preview = () => (
    <div data-block-workspace-preview="">
      <header data-block-workspace-head="">
        <strong>{file()}</strong>
        <Show when={edited(file())}>
          <div data-block-actions="">
            <Button variant="ghost" size="sm" onClick={() => settle(file(), "undone")}>
              Undo
            </Button>
            <Button size="sm" onClick={() => settle(file(), "kept")}>
              Keep changes
            </Button>
          </div>
        </Show>
      </header>
      <div data-block-workspace-text="" role="region" aria-label={`${file()} contents`} tabindex={0}>
        <For each={lines()} keyed={false}>
          {(line) => (
            <div data-block-workspace-line="" data-type={line().type}>
              <span aria-hidden="true">{line().number ?? "−"}</span>
              <span>
                <Show when={line().type !== "same"}>
                  <span data-block-workspace-sr="">{line().type === "add" ? "Added: " : "Removed: "}</span>
                </Show>
                {line().text || " "}
              </span>
            </div>
          )}
        </For>
      </div>
    </div>
  )
  const ConversationPane = () => (
    <div data-block-conversation="">
      <Conversation label="Conversation">
        <For each={messages()} keyed={(message) => message.id}>
          {(message) => (
            <div data-block-stack="">
              <div data-block-message="">{message().request}</div>
              <div data-block-response="">
                <Show when={message().status === "running"}>
                  <p data-block-workspace-wait="">
                    <StatusGlyph status="running" />
                    Reading the project
                  </p>
                </Show>
                <Show when={message().status === "error"}>
                  <p data-block-danger="">That didn’t work. Your message is back in the box.</p>
                </Show>
                <Show when={message().reply}>
                  <p>{message().reply}</p>
                </Show>
                <Show when={message().changes?.length}>
                  <ul data-block-workspace-changes="" aria-label="Changed files">
                    <For each={message().changes} keyed={(change) => change.file}>
                      {(change) => (
                        <li>
                          <button
                            type="button"
                            aria-label={`Open ${change().file}, ${change().status === "open" ? "changed" : change().status}`}
                            data-current={change().file === file() ? "" : undefined}
                            onClick={() => open(change().file)}
                          >
                            <span>{change().file}</span>
                            <Show
                              when={change().status === "open"}
                              fallback={<span>{change().status === "kept" ? "Kept" : "Undone"}</span>}
                            >
                              <span>
                                <span data-block-success="">+{change().added}</span>{" "}
                                <span data-block-danger="">−{change().removed}</span>
                              </span>
                            </Show>
                          </button>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>
              </div>
            </div>
          )}
        </For>
      </Conversation>

      <div data-block-dock="workspace">
        <Textarea
          aria-label="Message"
          value={draft()}
          onValueChange={(value) => setDraft(value)}
          submitShortcut="enter"
          onSubmit={() => void send()}
          placeholder="Ask for a change…"
          rows={2}
        />
        <div data-block-dock-bar="">
          <span data-block-xs="" data-block-mono="">
            {file()}
          </span>
          <Button
            size="icon"
            aria-label="Send message"
            title="Send message"
            disabled={!props.onSend || !draft().trim() || running()}
            onClick={() => void send()}
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M8 12.5v-9M4.25 7.25 8 3.5l3.75 3.75" />
            </svg>
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <section ref={root} data-sodium-block="agent-workspace" data-block-shell="" aria-label="Agent workspace">
      <header data-block-topbar="">
        <h2>{props.title ?? "Project workspace"}</h2>
        <Show when={Object.keys(originals()).length}>
          <span data-block-xs="" role="status">
            {Object.keys(originals()).length === 1
              ? "1 file to check"
              : `${Object.keys(originals()).length} files to check`}
          </span>
        </Show>
      </header>

      <Show
        when={narrow()}
        fallback={
          <Resizable orientation="horizontal" aria-label="Workspace layout" data-block-workspace="">
            <ResizablePanel defaultSize={20} minSize={16}>
              <FileTree />
            </ResizablePanel>
            <ResizableHandle aria-label="Resize file list" />
            <ResizablePanel defaultSize={45} minSize={28}>
              <Preview />
            </ResizablePanel>
            <ResizableHandle aria-label="Resize conversation" />
            <ResizablePanel defaultSize={35} minSize={28}>
              <ConversationPane />
            </ResizablePanel>
          </Resizable>
        }
      >
        <Tabs value={view()} onValueChange={(value) => setView(value as WorkspaceView)} data-block-workspace-mobile="">
          <TabsList aria-label="Workspace view" variant="underline">
            <TabsTab value="files">Files</TabsTab>
            <TabsTab value="preview">Document</TabsTab>
            <TabsTab value="conversation">Chat</TabsTab>
          </TabsList>
          <TabsPanel value="files" keepMounted>
            <FileTree />
          </TabsPanel>
          <TabsPanel value="preview" keepMounted>
            <Preview />
          </TabsPanel>
          <TabsPanel value="conversation" keepMounted>
            <ConversationPane />
          </TabsPanel>
        </Tabs>
      </Show>
    </section>
  )
}
