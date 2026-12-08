import { createEffect, createSignal, For, onSettled, Show } from "solid-js"
import type { AgentComponent, ObservedChange } from "@ui-sdk/solid/agent"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/solid/collapsible"
import { Button } from "@/components/ui/button"
import { agent } from "../agent"
import { actSteps, clearOverlay, highlightTarget, type Step } from "./agent-cursor"

const STATE_KEYS = ["value", "checked", "open", "pressed", "expanded", "pending", "disabled", "page", "playing", "version", "decision", "submitted"] as const

function stateOf(entry: AgentComponent) {
  const record = entry as Record<string, unknown>
  const parts = STATE_KEYS.filter((key) => key in record && record[key] !== undefined).map(
    (key) => `${key}: ${JSON.stringify(record[key])}`,
  )
  if (typeof record.min === "number" && typeof record.max === "number") {
    parts.push(`${record.min}..${record.max}`)
  }
  if (Array.isArray(entry.items) && entry.items.length) {
    parts.push(`${entry.items.length} items`)
  }
  if (entry.confirm) {
    parts.push(`confirm`)
  }
  return parts
}

function quickStepFor(entry: AgentComponent, action: string): { step: Step; runNow: boolean } {
  // The snapshot ref is unambiguous even when two row controls share a label.
  const ref = entry.ref
  const record = entry as Record<string, unknown>
  if (action === "press" && Array.isArray(entry.buttons) && entry.buttons.length) {
    return { step: { ref, action, args: [entry.buttons[0]] }, runNow: true }
  }
  if (
    action === "press" ||
    action === "toggle" ||
    action === "open" ||
    action === "close" ||
    action === "clear" ||
    action === "increment" ||
    action === "decrement" ||
    action === "expand" ||
    action === "collapse" ||
    action === "next" ||
    action === "previous" ||
    action === "play" ||
    action === "pause"
  ) {
    return { step: { ref, action, args: [] }, runNow: true }
  }
  if (action === "setPage") return { step: { ref, action, args: [typeof record.page === "number" ? record.page : 1] }, runNow: false }
  if (action === "setPlaying") return { step: { ref, action, args: [!Boolean(record.playing)] }, runNow: true }
  if (action === "setOpen") return { step: { ref, action, args: [!Boolean(record.open)] }, runNow: true }
  if (action === "setChecked") return { step: { ref, action, args: [!Boolean(record.checked)] }, runNow: true }
  if (action === "setPressed") return { step: { ref, action, args: [!Boolean(record.pressed)] }, runNow: true }
  if (action === "setExpanded") return { step: { ref, action, args: [!Boolean(record.expanded)] }, runNow: true }
  if (action === "setValue") {
    if (Array.isArray(record.value)) {
      const first = entry.items?.[0]?.value
      return { step: { ref, action, args: [first === undefined ? record.value : [first]] }, runNow: false }
    }
    if (Array.isArray(entry.items) && entry.items.length) {
      const current = record.value
      const idx = entry.items.findIndex((item) => item.value === current || item.label === current)
      const next = entry.items[(idx + 1) % entry.items.length]
      return { step: { ref, action, args: [next.label] }, runNow: true }
    }
    if (typeof record.value === "number") {
      const min = typeof record.min === "number" ? record.min : 0
      const max = typeof record.max === "number" ? record.max : 100
      const stepSize = typeof record.step === "number" ? record.step : Math.max(1, Math.round((max - min) / 10))
      const next = record.value + stepSize > max ? min : record.value + stepSize
      return { step: { ref, action, args: [next] }, runNow: true }
    }
    return { step: { ref, action, args: ["Example"] }, runNow: false }
  }
  const itemAction = /^(excludeSource|includeSource|keepFinding|dropFinding|resetFinding|selectVersion|checkItem|uncheckItem)$/
  if (itemAction.test(action) && entry.items?.length) {
    const item = entry.items.find(item =>
      action.endsWith("Source") ? /^(?:Source |\[)/i.test(item.label) :
      action.endsWith("Finding") ? /^(?:Finding |#)/i.test(item.label) :
      action === "selectVersion" ? /^v\d/i.test(item.label) : !/^v\d/i.test(item.label)
    ) ?? entry.items[0]
    return { step: { ref, action, args: [item.value] }, runNow: false }
  }
  return { step: { ref, action, args: [] }, runNow: false }
}

type RunResult = { ok: boolean; text: string; meta?: string }

/** One runner for the stage and the advanced inspector, including cancellation. */
function createAgentRunner(scope: () => HTMLElement | undefined) {
  const [result, setResult] = createSignal<RunResult | null>(null)
  const [running, setRunning] = createSignal(false)
  let currentRun: AbortController | undefined

  const stop = () => {
    currentRun?.abort()
    currentRun = undefined
    setRunning(false)
    clearOverlay()
  }

  const reset = () => {
    stop()
    setResult(null)
  }

  onSettled(() => stop)

  const run = async (source: string, batched = false) => {
    if (currentRun) return
    let parsed: Step[]
    try {
      const value = JSON.parse(source)
      if (!Array.isArray(value)) throw new Error("Steps must be an array of { ref, action, args }.")
      parsed = value
    } catch (error) {
      setResult({ ok: false, text: error instanceof Error ? error.message : String(error) })
      return
    }
    const controller = new AbortController()
    currentRun = controller
    setRunning(true)
    setResult(null)
    const started = performance.now()
    try {
      if (batched) {
        const response = await agent.act({ steps: parsed }, { signal: controller.signal })
        if (!controller.signal.aborted) setResult({
          ok: response.ok,
          meta: `1 call · ${Math.max(1, Math.round(performance.now() - started))} ms`,
          text: JSON.stringify(response, null, 2),
        })
      } else {
        const responses = await actSteps(parsed, controller.signal, scope())
        if (!controller.signal.aborted) setResult({
          ok: responses.length === parsed.length && responses.every((r) => r.ok),
          meta: `${responses.length} ${responses.length === 1 ? "step" : "steps"} · ${Math.max(1, Math.round(performance.now() - started))} ms`,
          text: JSON.stringify(responses.length === 1 ? responses[0] : responses, null, 2),
        })
      }
    } catch (error) {
      if (!controller.signal.aborted) setResult({ ok: false, text: error instanceof Error ? error.message : String(error) })
    } finally {
      if (currentRun === controller) {
        currentRun = undefined
        setRunning(false)
      }
    }
  }
  return { result, running, run, stop, reset }
}

/** Inspect the live bridge and edit or run custom steps without starting a second runner. */
function AgentPanel(props: {
  steps: string
  previewKey?: string
  scope: () => HTMLElement | undefined
  runner: ReturnType<typeof createAgentRunner>
  onChange: () => void
}) {
  const [entries, setEntries] = createSignal<AgentComponent[]>([])
  const [steps, setSteps] = createSignal(() => props.steps)
  const [raw, setRaw] = createSignal(false)
  const [open, setOpen] = createSignal(false)
  let textareaRef: HTMLTextAreaElement | undefined

  const refresh = () =>
    setEntries(agent.snapshot().filter((e) => e.component !== "more" && e.component !== "closed" && !(e as { offPage?: boolean }).offPage))

  onSettled(() => {
    const scope = props.scope()
    let root = scope?.firstElementChild
    let ready = !!scope?.querySelector("[data-slot]")
    let frame = requestAnimationFrame(refresh)
    const scheduleRefresh = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(refresh)
    }
    // Composite demos can implement button actions in application state without
    // an observed value change. Track their rendered content as well. A lazy
    // mount or a fresh Reset replaces the root, so it isn't a dirty edit.
    const observer = scope ? new MutationObserver(() => {
      const nextRoot = scope.firstElementChild
      const nextReady = !!scope.querySelector("[data-slot]")
      if (ready && nextReady && nextRoot === root) props.onChange()
      root = nextRoot
      ready = nextReady
      scheduleRefresh()
    }) : undefined
    if (scope) observer?.observe(scope, {
      childList: true, subtree: true, characterData: true, attributes: true,
      attributeFilter: ["aria-pressed", "aria-checked", "aria-expanded", "aria-selected", "data-state", "data-status"],
    })
    const unsubscribe = agent.subscribe((_change: ObservedChange) => {
      scheduleRefresh()
      props.onChange()
    })
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
      clearOverlay()
      unsubscribe()
    }
  })

  createEffect(() => [props.previewKey, props.runner.running(), open()], () => {
    const frame = requestAnimationFrame(refresh)
    return () => cancelAnimationFrame(frame)
  })

  const triggerAction = (entry: AgentComponent, action: string) => {
    if (props.runner.running()) return
    const { step, runNow } = quickStepFor(entry, action)
    if (runNow) {
      void props.runner.run(JSON.stringify([step]))
    } else {
      setSteps(JSON.stringify([step], null, 2))
      textareaRef?.focus()
    }
  }

  return (
    <section class="agent-panel" data-agent-hidden aria-label="Agent view">
      <Collapsible open={open()} onOpenChange={setOpen}>
        <header class="agent-panel-head">
          <div class="agent-panel-title">
            <CollapsibleTrigger class="agent-panel-toggle">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m6 4 4 4-4 4" />
              </svg>
              <strong>Agent inspector</strong>
            </CollapsibleTrigger>
          </div>
          <div class="row agent-panel-head-actions">
            <Button variant="ghost" size="sm" aria-pressed={raw() ? "true" : "false"} onClick={() => setRaw(!raw())}>
              {raw() ? "Table" : "JSON"}
            </Button>
          </div>
        </header>

        <CollapsiblePanel keepMounted class="agent-panel-body">
          <div class="agent-grid">
            <div class="agent-snapshot">
              <Show
                when={!raw()}
                fallback={<pre class="agent-json">{JSON.stringify(entries(), null, 2)}</pre>}
              >
                <ul class="agent-list" onMouseLeave={() => highlightTarget(null)}>
                  <For each={entries()} fallback={<li class="muted">No components registered yet.</li>}>
                    {(entry) => (
                      <li
                        onMouseEnter={() => highlightTarget(entry.ref, props.scope?.())}
                        onFocusIn={() => highlightTarget(entry.ref, props.scope?.())}
                        onFocusOut={() => highlightTarget(null)}
                      >
                        <span class="agent-ref">{entry.ref}</span>
                        <span class="agent-kind">{entry.component}</span>
                        <span class="agent-label">{entry.label ?? "(no label)"}</span>
                        <Show when={stateOf(entry).length}>
                          <span class="agent-state">{stateOf(entry).join("  ")}</span>
                        </Show>
                        <span class="agent-actions">
                          <For each={entry.actions}>
                            {(action) => (
                              <button
                                type="button"
                                class="agent-action-btn"
                                disabled={props.runner.running()}
                                title={`Run ${action} on ${entry.label ?? entry.ref}`}
                                onClick={() => triggerAction(entry, action)}
                              >
                                {action}
                              </button>
                            )}
                          </For>
                        </span>
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
            </div>

            <div class="agent-console">
              <div class="agent-console-head">
                <label class="agent-console-label" for="agent-steps">
                  <code>agent.act({"{ steps }"})</code>
                </label>
                <Show when={steps() !== props.steps}>
                  <button type="button" class="agent-reset-link" onClick={() => setSteps(props.steps)}>
                    Reset steps
                  </button>
                </Show>
              </div>
              <textarea
                ref={textareaRef}
                id="agent-steps"
                spellcheck={false}
                rows={5}
                value={steps()}
                onInput={(event) => setSteps(event.currentTarget.value)}
              />
              <div class="row">
                <Button size="sm" variant="accent" onClick={() => props.runner.running() ? props.runner.stop() : void props.runner.run(steps())}>
                  {props.runner.running() ? "Stop" : "Run steps"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void props.runner.run(steps(), true)} disabled={props.runner.running()} title="Execute all steps in a single agent.act() call">
                  Run batch
                </Button>
              </div>
              <Show when={props.runner.result()}>{(r) => <pre class="agent-json agent-result">{r().text}</pre>}</Show>
            </div>
          </div>
        </CollapsiblePanel>
      </Collapsible>
    </section>
  )
}

export { AgentPanel, createAgentRunner }
