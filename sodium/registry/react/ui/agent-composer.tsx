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
import { Conversation } from "@/components/ui/conversation"
import { ModelSelector, type ModelOption } from "@/components/ui/model-selector"
import { EffortSelector, type Effort } from "@/components/ui/effort-selector"
import { StatusGlyph } from "@/components/ui/status-glyph"
import { StatusIndicator } from "@/components/ui/status-indicator"
import { Button } from "@/components/ui/button"
import {
  finishTurn,
  patchTurn,
  startTurn,
  stepStatus,
  turnLabels,
  type AgentReply,
  type AgentTurn,
} from "@/lib/sodium-agent-composer"
import { flipKeyed } from "@/lib/sodium-flip"
import "./block-layout.css"
import "./agent-dock.css"
import "./agent-composer.css"

export type { AgentReply } from "@/lib/sodium-agent-composer"
export type AgentRequest = { prompt: TokenInputValue; files: File[]; model: string; effort: Effort }
export type AgentComposerProps = {
  title?: string
  models?: ModelOption[]
  defaultModel?: string
  mentions?: { value: string; label: string }[]
  promptStarters?: { label: string; text: string; file: string }[]
  initialPrompt?: TokenInputValue
  onSend?: (request: AgentRequest, signal: AbortSignal, onStep: (step: string) => void) => Promise<AgentReply>
}

export function AgentComposer(props: AgentComposerProps = {}) {
  const [prompt, setPrompt] = useState<TokenInputValue>(() => props.initialPrompt ?? [])
  const [attachments, setAttachments] = useState<File[]>([])
  const [selectedModel, setModel] = useState(() => props.defaultModel ?? "")
  const [effort, setEffort] = useState<Effort>("balanced")
  const [turns, setTurns] = useState<AgentTurn<AgentRequest>[]>([])
  const task = useRef<AbortController | null>(null)
  const counter = useRef(0)
  const root = useRef<HTMLElement>(null)
  useEffect(() => () => task.current?.abort(), [])

  const model =
    props.models?.find((item) => !item.disabled && item.value === selectedModel)?.value ??
    props.models?.find((item) => !item.disabled)?.value ??
    ""
  const empty = !toLabel(prompt).trim()
  const status = turns.at(-1)?.status ?? "idle"
  const running = status === "running"
  const modelLabel = (value: string) => props.models?.find((item) => item.value === value)?.label ?? value
  const focusEditor = () => root.current?.querySelector<HTMLElement>("[data-slot='token-input-editor']")?.focus()
  const relocate = (change: () => void) =>
    flipKeyed(root.current, "[data-block-dock]", "data-block-dock", () => {
      change()
      return true
    })

  async function run(id: number, request: AgentRequest) {
    if (!props.onSend || task.current) return
    const controller = new AbortController()
    task.current = controller
    const patch = (change: (turn: AgentTurn<AgentRequest>) => Partial<AgentTurn<AgentRequest>>) => {
      if (!controller.signal.aborted) setTurns((old) => patchTurn(old, id, change))
    }
    relocate(() => setTurns((old) => startTurn(old, id, request)))
    try {
      const reply = await props.onSend(request, controller.signal, (step) =>
        patch((turn) => ({ steps: [...turn.steps, step] })),
      )
      patch(() => finishTurn(reply))
    } catch {
      patch(() => ({ status: "error" }))
    } finally {
      if (task.current === controller) task.current = null
    }
  }

  function send() {
    if (!props.onSend || task.current || empty) return
    const request = { prompt, files: attachments, model, effort }
    setPrompt([])
    setAttachments([])
    void run(++counter.current, request)
  }

  function stop() {
    task.current?.abort()
    task.current = null
    const last = turns.at(-1)
    if (!last) return
    setTurns((old) => patchTurn(old, last.id, () => ({ status: "idle" })))
    if (empty) setPrompt(last.request.prompt)
  }

  function restart() {
    task.current?.abort()
    task.current = null
    setPrompt([])
    setAttachments([])
    relocate(() => setTurns([]))
    focusEditor()
  }

  return (
    <section
      ref={root}
      data-sodium-block="agent-composer"
      data-block-shell=""
      data-phase={turns.length ? "thread" : "idle"}
      aria-label="Agent composer"
    >
      <div data-block-composer-stage="">
        {turns.length > 0 ? (
          <>
            <header data-block-composer-bar="">
              <StatusIndicator status={status} label={turnLabels[status]} />
              <Button variant="ghost" size="sm" onClick={restart}>
                New request
              </Button>
            </header>
            <div data-block-composer-inner="">
              <Conversation label="Request and reply">
                {turns.map((turn) => (
                  <div key={turn.id} data-block-stack="">
                    <div data-block-message="">
                      {turn.request.prompt.map((part, index) =>
                        typeof part === "string" ? (
                          part
                        ) : (
                          <span key={index} data-block-composer-file="">
                            {part.label}
                          </span>
                        ),
                      )}
                      {turn.request.files.map((file, index) => (
                        <span key={file.name + index} data-block-composer-file="">
                          {file.name}
                        </span>
                      ))}
                    </div>
                    <div data-block-response="">
                      {turn.steps.length ? (
                        <ul data-block-composer-steps="" aria-label="Steps">
                          {turn.steps.map((step, index) => (
                            <li key={index}>
                              <StatusGlyph status={stepStatus(turn, index)} />
                              {step}
                            </li>
                          ))}
                        </ul>
                      ) : turn.status === "running" ? (
                        <p data-block-composer-start="">
                          <StatusGlyph status="running" />
                          Starting
                        </p>
                      ) : null}
                      {turn.text ? <p>{turn.text}</p> : null}
                      {turn.files.length ? (
                        <ul data-block-composer-files="" aria-label="Changed files">
                          {turn.files.map((file) => (
                            <li key={file.name}>
                              <span>{file.name}</span>
                              <span>{file.detail}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {turn.status === "success" ? (
                        <small data-block-xs="">
                          {modelLabel(turn.request.model)}, {turn.request.effort}
                        </small>
                      ) : null}
                      {turn.status === "idle" ? (
                        <p data-block-muted="">Stopped. Your request is back in the box.</p>
                      ) : null}
                      {turn.status === "error" ? (
                        <div data-block-composer-failure="" role="alert">
                          <p>The request didn’t finish.</p>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={running}
                            onClick={() => void run(turn.id, turn.request)}
                          >
                            Try again
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
              </Conversation>
            </div>
          </>
        ) : (
          <h2 data-block-composer-title="">{props.title ?? "What needs doing?"}</h2>
        )}

        <div data-block-dock="composer">
          <TokenInput value={prompt} onValueChange={(value) => setPrompt(value)} onSubmit={send}>
            <TokenInputEditor
              aria-label="Request"
              placeholder={turns.length ? "Ask for a change…" : "Describe the task, or type @ to add a file…"}
            />
            <TriggerMenu triggers={[{ char: "@", type: "file", items: props.mentions ?? [] }]} />
          </TokenInput>

          <FileInput
            aria-label="Attachments"
            multiple
            value={attachments}
            onValueChange={(value) => setAttachments(value)}
            maxFiles={5}
            maxSize={10_000_000}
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
                  value={model}
                  onValueChange={(value) => {
                    if (value) setModel(value)
                  }}
                />
              </div>
              <EffortSelector
                value={effort}
                onValueChange={(value) => {
                  if (value) setEffort(value)
                }}
              />
              <Button
                data-block-send-request=""
                size="icon"
                aria-label={running ? "Stop request" : "Send request"}
                title={running ? "Stop request" : "Send request"}
                disabled={!running && (!props.onSend || empty)}
                onClick={() => (running ? stop() : send())}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  {running ? (
                    <rect x="4.5" y="4.5" width="7" height="7" rx="1.5" fill="currentColor" />
                  ) : (
                    <path
                      d="M8 12.5v-9M4.25 7.25 8 3.5l3.75 3.75"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </svg>
              </Button>
            </div>
          </FileInput>
        </div>

        {!turns.length && props.promptStarters?.length ? (
          <div data-block-starters="" role="group" aria-label="Start from an example">
            {props.promptStarters.map((starter) => (
              <button
                key={starter.label}
                type="button"
                data-block-starter=""
                onClick={() => {
                  setPrompt([starter.text, { type: "file", value: starter.file, label: starter.file }])
                  focusEditor()
                }}
              >
                <span>{starter.label}</span>
                <span data-block-mono="" data-block-xs="">
                  {starter.file}
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}
