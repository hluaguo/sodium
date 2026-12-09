"use client"
import { useEffect, useRef, useState } from "react"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"
import { Resizable, ResizablePanel, ResizableHandle } from "@/components/ui/resizable"
import { Tree } from "@/components/ui/tree"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { StatusIndicator } from "@/components/ui/status-indicator"
import { files, fileText } from "@/lib/sodium-blocks-data"
import "./block-shell.css"

function useBlockState<T>(initial: () => T) {
  const [value, set] = useState(initial)
  return [() => value, set] as const
}

export type WorkspaceMessage = { id: number; request: string; file: string; reply: string }
export type AgentWorkspaceProps = { onSend?: (message: string, file: string) => string }

export function AgentWorkspace(props: AgentWorkspaceProps = {}) {
  const [isNarrow, setNarrow] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches,
  )
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!root.current) return
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < 640))
    observer.observe(root.current)
    return () => observer.disconnect()
  }, [])
  const narrow = () => isNarrow
  const [file, setFile] = useBlockState(() => "brief.md")
  const [draft, setDraft] = useBlockState(() => "Summarize the brief.")
  const [messages, setMessages] = useBlockState<WorkspaceMessage[]>(() => [
    {
      id: 1,
      request: "What is the goal?",
      file: "brief.md",
      reply: "Prepare a concise weekly summary with the next three actions.",
    },
  ])

  const lines = () => (fileText[file()] ?? "").split("\n")

  function send() {
    if (!draft().trim()) return
    const thread = root.current?.querySelector<HTMLElement>("[data-block-thread]")
    const wasAtEnd = thread && thread.scrollHeight - thread.scrollTop - thread.clientHeight <= 24
    const request = draft().trim()
    const context = file()
    const reply = props.onSend?.(request, context) ?? "Context attached: " + context + ". Draft prepared for review."
    setMessages((previous) => [...previous, { id: previous.length + 1, request, file: context, reply }])
    setDraft("")
    if (wasAtEnd)
      requestAnimationFrame(() => {
        if (thread.isConnected) thread.scrollTop = thread.scrollHeight
      })
  }

  const FileTree = () => (
    <div data-block-workspace-tree="">
      <Tree
        aria-label="Project files"
        items={files}
        value={file()}
        onValueChange={(value) => {
          if (typeof value === "string" && fileText[value]) setFile(value)
        }}
        defaultExpanded={["project"]}
        expandOnPress
      />
    </div>
  )
  const Preview = () => (
    <div data-block-workspace-preview="">
      <div data-block-code-lines="">
        {lines().map((line, idx) => (
          <div key={idx} data-block-code-line="">
            <span data-block-line-num="">{idx + 1}</span>
            <span data-block-line-text="">{line || " "}</span>
          </div>
        ))}
      </div>
    </div>
  )
  const ConversationPane = () => (
    <div data-block-conversation="">
      <div data-block-thread="">
        {messages().map((message) => (
          <div key={message.id} data-block-stack="">
            <div data-block-message="">{message.request}</div>
            <div data-block-response="">
              <strong>Assistant · {message.file}</strong>
              <p>{message.reply}</p>
            </div>
          </div>
        ))}
      </div>

      <div data-block-dock="">
        <Textarea
          aria-label="Message"
          value={draft()}
          onValueChange={(value) => setDraft(value)}
          placeholder="Ask about the selected file…"
          rows={3}
        />
        <div data-block-dock-bar="">
          <span data-block-xs="" data-block-mono="">
            Context: {file()}
          </span>
          <Button size="sm" disabled={!draft().trim()} onClick={send}>
            Send message
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <section ref={root} data-sodium-block="agent-workspace" aria-label="Agent workspace">
      <header data-block-topbar="">
        <div data-block-title-group="">
          <h2>Project workspace</h2>
          <span data-block-mono="" data-block-xs="">
            {file()}
          </span>
        </div>
        <StatusIndicator status="idle" label="Ready" />
      </header>

      {narrow() ? (
        <Tabs defaultValue="files" data-block-workspace-mobile="">
          <TabsList aria-label="Workspace view" variant="underline">
            <TabsTab value="files">Files</TabsTab>
            <TabsTab value="preview">Preview</TabsTab>
            <TabsTab value="conversation">Conversation</TabsTab>
          </TabsList>
          <TabsPanel value="files" keepMounted>
            {FileTree()}
          </TabsPanel>
          <TabsPanel value="preview" keepMounted>
            {Preview()}
          </TabsPanel>
          <TabsPanel value="conversation" keepMounted>
            {ConversationPane()}
          </TabsPanel>
        </Tabs>
      ) : (
        <Resizable orientation="horizontal" aria-label="Workspace layout" data-block-workspace="">
          <ResizablePanel defaultSize={32} minSize={24}>
            <div data-block-workspace-files="">
              {FileTree()}
              {Preview()}
            </div>
          </ResizablePanel>
          <ResizableHandle aria-label="Resize file pane" />
          <ResizablePanel defaultSize={68} minSize={40}>
            {ConversationPane()}
          </ResizablePanel>
        </Resizable>
      )}
    </section>
  )
}
