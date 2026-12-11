"use client"
import { useEffect, useRef, useState } from "react"
import { TokenInput, TokenInputEditor, TriggerMenu, toLabel, type TokenInputValue } from "@/components/ui/token-input"
import {
  FileInput,
  FileInputDropzone,
  FileInputTrigger,
  FileInputList,
  FileInputItem,
  FileInputItemRemove,
} from "@/components/ui/file-input"
import { ModelSelector, type ModelOption } from "@/components/ui/model-selector"
import { EffortSelector, type Effort } from "@/components/ui/effort-selector"
import { StatusIndicator } from "@/components/ui/status-indicator"
import { Button } from "@/components/ui/button"
import "./block-layout.css"
import "./agent-dock.css"
import "./agent-composer.css"

function useBlockState<T>(initial: () => T) {
  const [value, set] = useState(initial)
  return [() => value, set] as const
}

export type AgentRequest = { prompt: TokenInputValue; files: File[]; model: string; effort: Effort }
export type AgentComposerProps = {
  models?: ModelOption[]
  defaultModel?: string
  mentions?: { value: string; label: string }[]
  promptStarters?: { label: string; text: string; file: string }[]
  initialPrompt?: TokenInputValue
  onSend?: (request: AgentRequest, signal: AbortSignal) => Promise<string>
}

export function AgentComposer(props: AgentComposerProps = {}) {
  const [prompt, setPrompt] = useBlockState<TokenInputValue>(() => props.initialPrompt ?? [])
  const [attachments, setAttachments] = useBlockState<File[]>(() => [])
  const [selectedModel, setModel] = useBlockState(() => props.defaultModel ?? "")
  const model = () =>
    props.models?.find((item) => !item.disabled && item.value === selectedModel())?.value ??
    props.models?.find((item) => !item.disabled)?.value ??
    ""
  const [effort, setEffort] = useBlockState<Effort>(() => "balanced")
  const [status, setStatus] = useBlockState<"idle" | "running" | "success" | "error">(() => "idle")
  const [reply, setReply] = useBlockState(() => "")
  const [sent, setSent] = useBlockState(() => "")
  const [error, setError] = useBlockState(() => "")
  const task = useRef<AbortController | null>(null)
  useEffect(() => () => task.current?.abort(), [])

  async function send() {
    if (!props.onSend || task.current || !toLabel(prompt()).trim()) return
    const controller = new AbortController()
    task.current = controller
    const request = { prompt: prompt(), files: attachments(), model: model(), effort: effort() }
    setSent(toLabel(request.prompt))
    setReply("")
    setError("")
    setStatus("running")
    try {
      const response = await props.onSend(request, controller.signal)
      if (!controller.signal.aborted) {
        setReply(response)
        setStatus("success")
      }
    } catch {
      if (!controller.signal.aborted) {
        setError("Run failed. Try again.")
        setStatus("error")
      }
    } finally {
      if (task.current === controller) task.current = null
    }
  }

  function stop() {
    task.current?.abort()
    task.current = null
    setStatus("idle")
    setError("Run stopped.")
  }

  function applyStarter(text: string, file: string) {
    if (status() === "running") return
    setPrompt([text, { type: "file", value: file, label: file }])
  }

  return (
    <section data-sodium-block="agent-composer" data-block-shell="" aria-label="Agent composer">
      <header data-block-topbar="">
        <h2>New request</h2>
        <StatusIndicator
          status={status()}
          label={
            status() === "running"
              ? "Running"
              : status() === "success"
                ? "Complete"
                : status() === "error"
                  ? "Failed"
                  : "Ready"
          }
        />
      </header>

      <div data-block-composer-stage="">
        <div data-block-composer-inner="">
          {sent() || reply() || error() ? (
            <div data-block-stack="">
              {sent() ? <div data-block-message="">{sent()}</div> : null}
              {status() === "running" ? (
                <div data-block-streaming="">
                  <span data-block-xs="">Working…</span>
                  <div data-block-beam="" aria-hidden="true" />
                </div>
              ) : null}
              {reply() ? (
                <div data-block-response="">
                  <strong>Assistant</strong>
                  <p>{reply()}</p>
                </div>
              ) : null}
              {error() ? (
                <p role="status" data-block-muted="">
                  {error()}
                </p>
              ) : null}
            </div>
          ) : (
            <div data-block-starters="">
              {(props.promptStarters ?? []).map((starter) => (
                <button
                  key={starter.label}
                  type="button"
                  data-block-starter=""
                  onClick={() => applyStarter(starter.text, starter.file)}
                >
                  <span>{starter.label}</span>
                  <span data-block-mono="" data-block-xs="">
                    @{starter.file}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div data-block-dock="">
          <TokenInput value={prompt()} onValueChange={(value) => setPrompt(value)} readOnly={status() === "running"}>
            <TokenInputEditor aria-label="Request" placeholder="Ask anything, or type @ to add context…" />
            <TriggerMenu triggers={[{ char: "@", type: "file", items: props.mentions ?? [] }]} />
          </TokenInput>

          <FileInput
            aria-label="Attachments"
            multiple
            value={attachments()}
            onValueChange={(value) => setAttachments(value)}
            maxFiles={5}
            maxSize={10_000_000}
            disabled={status() === "running"}
          >
            <FileInputList>
              <FileInputItem>
                {({ file }) => (
                  <>
                    <span>{file.name}</span>
                    <FileInputItemRemove aria-label={"Remove " + file.name}>×</FileInputItemRemove>
                  </>
                )}
              </FileInputItem>
            </FileInputList>
            <div data-block-dock-bar="">
              <div data-block-dock-left="">
                <FileInputDropzone>
                  <FileInputTrigger aria-label="Attach files" title="Attach files" data-block-attach="">
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m6 11 4.5-4.5a1.5 1.5 0 0 0-2-2L3.5 9.5a3 3 0 0 0 4 4l5-5a4.5 4.5 0 0 0-6.5-6.2L2 6.5" />
                    </svg>
                  </FileInputTrigger>
                </FileInputDropzone>
                <div data-block-select="">
                  <ModelSelector
                    models={props.models ?? []}
                    value={model()}
                    disabled={status() === "running"}
                    onValueChange={(v) => {
                      if (v) setModel(v)
                    }}
                  />
                </div>
                <EffortSelector
                  value={effort()}
                  disabled={status() === "running"}
                  onValueChange={(v) => {
                    if (v) setEffort(v)
                  }}
                />
              </div>
              <div data-block-actions="">
                {sent() || reply() || error() || toLabel(prompt()).trim() || attachments().length ? (
                  <Button
                    variant="ghost"
                    data-block-clear-request=""
                    aria-label="Clear request"
                    size="sm"
                    disabled={status() === "running"}
                    onClick={() => {
                      setPrompt([])
                      setAttachments([])
                      setSent("")
                      setReply("")
                      setError("")
                      setStatus("idle")
                    }}
                  >
                    Clear
                  </Button>
                ) : null}
                <Button
                  data-block-send-request=""
                  size="sm"
                  variant={status() === "running" ? "outline" : "primary"}
                  disabled={status() !== "running" && (!props.onSend || !toLabel(prompt()).trim())}
                  onClick={() => {
                    if (status() === "running") stop()
                    else void send()
                  }}
                >
                  {status() === "running" ? "Stop run" : status() === "error" ? "Retry run" : "Send request"}
                </Button>
              </div>
            </div>
          </FileInput>
        </div>
      </div>
    </section>
  )
}
