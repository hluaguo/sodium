"use client"
import { useState, useRef, useEffect } from "react"
import { Button } from "./button"
import { Textarea } from "./textarea"
import { promptModes, promptScopes, starters, type PromptMode, type PromptScope, type PromptRequest } from "@/lib/sodium-ai-prompt-bar"
import "./ai-prompt-bar.css"

function useBlockState<T>(initial: T | (() => T)) {
  const [value, set] = useState(initial)
  return [() => value, set] as const
}

export type { PromptMode, PromptScope, PromptRequest }
export type AiPromptBarProps = { onSubmit: (request: PromptRequest, signal: AbortSignal) => Promise<string>; initialPrompt?: string }

export function AiPromptBar(props: AiPromptBarProps) {
  const [mode, setMode] = useBlockState<PromptMode>("Ask")
  const [scope, setScope] = useBlockState<PromptScope[]>(["Current file"])
  const [prompt, setPrompt] = useBlockState(() => props.initialPrompt ?? "")
  const [status, setStatus] = useBlockState<"idle" | "running" | "complete" | "stopped" | "error">("idle")
  const [sent, setSent] = useBlockState<PromptRequest | null>(null)
  const [requestNumber, setRequestNumber] = useBlockState(0)
  const [reply, setReply] = useBlockState("")
  const task = useRef<AbortController | null>(null)
  useEffect(() => () => task.current?.abort(), [])

  function toggleScope(item: PromptScope) {
    setScope(old => old.includes(item) ? old.filter(value => value !== item) : [...old, item])
  }
  async function submit() {
    if (task.current || !prompt().trim()) return
    const controller = new AbortController()
    task.current = controller
    const request = { prompt: prompt().trim(), mode: mode(), scope: [...scope()] }
    setRequestNumber(old => old + 1)
    setSent(request)
    setReply("")
    setStatus("running")
    try {
      const response = await props.onSubmit(request, controller.signal)
      if (task.current === controller && !controller.signal.aborted) {
        setReply(response)
        setStatus("complete")
      }
    } catch {
      if (task.current === controller && !controller.signal.aborted) setStatus("error")
    } finally {
      if (task.current === controller) task.current = null
    }
  }
  function stop() {
    task.current?.abort()
    task.current = null
    setStatus("stopped")
  }
  const running = () => status() === "running"
  const statusText = () => ({ idle: "Ready", running: "Working…", complete: "Complete", stopped: "Stopped", error: "Request failed. Try again." })[status()]

  return <section data-slot="ai-prompt-bar" aria-label="AI prompt bar" data-state={status()}>
    <header data-apb-head=""><h2>New prompt</h2><span role="status" data-apb-state=""><span data-apb-dot="" aria-hidden="true" />{statusText()}</span></header>
    <div data-apb-composer="">
      <Textarea aria-label="Prompt" placeholder="What would you like to do?" rows={2} value={prompt()} onValueChange={setPrompt} readOnly={running()} onKeyDown={event => {
        if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && !event.nativeEvent.isComposing) { event.preventDefault(); void submit() }
      }} />
      <div data-apb-toolbar="">
        <div data-apb-mode="" role="group" aria-label="Prompt mode">
          {promptModes.map(item => <Button key={item} size="sm" variant={mode() === item ? "primary" : "ghost"} aria-pressed={mode() === item ? "true" : "false"} disabled={running()} onClick={() => setMode(item)}>{item}</Button>)}
        </div>
        <div data-apb-context="" role="group" aria-label="Context scope">
          {promptScopes.map(item => <Button key={item} size="sm" variant={scope().includes(item) ? "secondary" : "ghost"} aria-pressed={scope().includes(item) ? "true" : "false"} disabled={running()} onClick={() => toggleScope(item)}><span aria-hidden="true">{scope().includes(item) ? "✓" : "+"}</span>{item}</Button>)}
        </div>
        <Button data-apb-send="" aria-label={running() ? "Stop prompt" : "Submit prompt"} disabled={!running() && !prompt().trim()} onClick={() => { if (running()) stop(); else void submit() }}>
          <span data-apb-symbol="" aria-hidden="true">
            <svg data-apb-arrow="" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 13V3m-4 4 4-4 4 4" /></svg>
            <svg data-apb-stop="" viewBox="0 0 16 16" fill="currentColor"><rect x="4" y="4" width="8" height="8" rx="1" /></svg>
          </span>
          <span data-apb-action-label="" aria-hidden="true"><span data-apb-send-label="">Send</span><span data-apb-stop-label="">Stop</span></span>
        </Button>
      </div>
    </div>
    <div data-apb-starters="" role="group" aria-label="Starter prompts">
      {starters.map(starter => <Button key={starter.label} variant="ghost" size="sm" disabled={running()} onClick={() => setPrompt(starter.prompt)}>{starter.label}</Button>)}
    </div>
    <div data-apb-transcript="" aria-label="Transcript preview">
      {sent() ? <div data-apb-exchange="" key={requestNumber()}>
        <div data-apb-message=""><span data-apb-meta="">{sent()!.mode} · {sent()!.scope.join(", ") || "No context"}</span><p>{sent()!.prompt}</p></div>
        <div data-apb-response="" role="status"><span data-apb-response-dot="" aria-hidden="true" /><span>{running() ? "Preparing response…" : reply() || statusText()}</span></div>
      </div> : <p data-apb-meta="">No requests yet.</p>}
    </div>
  </section>
}
