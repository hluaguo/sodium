import { createEffect, createSignal, For, onSettled, Show } from "solid-js"
import type { AgentComponent, ObservedChange } from "@ui-sdk/solid/agent"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/solid/collapsible"
import { Button } from "@/components/ui/button"
import { agent } from "../agent"
import { actStep, actSteps, clearOverlay, highlightTarget, type Step } from "./agent-cursor"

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

/**
 * What an agent sees on this page, live: the ui-sdk agent bridge snapshot, and
 * a console that sends `act` steps through the same bridge an AI would use.
 */
function AgentPanel(props: { steps: string; title?: string; previewKey?: string; scope?: () => HTMLElement | undefined }) {
  const [entries, setEntries] = createSignal<AgentComponent[]>([])
  const [steps, setSteps] = createSignal(() => props.steps)
  const [result, setResult] = createSignal<{ ok: boolean; text: string; meta?: string } | null>(null)
  const [running, setRunning] = createSignal(false)
  const [flash, setFlash] = createSignal<string | null>(null)
  const [lastEvent, setLastEvent] = createSignal<{ source: string; summary: string } | null>(null)
  const [raw, setRaw] = createSignal(false)
  let currentRun: AbortController | undefined
  let textareaRef: HTMLTextAreaElement | undefined

  // Leave out what the bridge remembers from pages we navigated away from.
  const refresh = () =>
    setEntries(agent.snapshot().filter((e) => e.component !== "more" && e.component !== "closed" && !(e as { offPage?: boolean }).offPage))

  onSettled(() => {
    // Components register as they mount; read once they have.
    const frame = requestAnimationFrame(refresh)
    // Lazy playgrounds and conditional parts can mount after this panel. Registration
    // may not emit a value-change event, so refresh when the preview's DOM changes.
    const scope = props.scope?.()
    const observer = scope ? new MutationObserver(refresh) : undefined
    if (scope) observer?.observe(scope, { childList: true, subtree: true })
    const unsubscribe = agent.subscribe((change: ObservedChange) => {
      queueMicrotask(refresh)
      // Light up the row that changed.
      setFlash(null)
      requestAnimationFrame(() => setFlash(change.ref))
      const label = change.label ?? change.component
      setLastEvent({
        source: change.source,
        summary: `${label} · ${change.key} → ${JSON.stringify(change.value)}`,
      })
    })
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
      currentRun?.abort()
      clearOverlay()
      unsubscribe()
    }
  })

  // Only a different component, never a code-framework selection, resets the console.
  createEffect(
    () => props.previewKey,
    () => {
      setResult(null)
      setLastEvent(null)
      const frame = requestAnimationFrame(refresh)
      return () => {
        cancelAnimationFrame(frame)
        currentRun?.abort()
        clearOverlay()
      }
    },
  )

  const parseSteps = (): Step[] | null => {
    let parsed: unknown
    try {
      parsed = JSON.parse(steps())
    } catch (error) {
      setResult({ ok: false, text: `Steps aren't valid JSON: ${(error as Error).message}` })
      return null
    }
    if (!Array.isArray(parsed)) {
      setResult({ ok: false, text: "Steps should be an array of { ref, action, args }." })
      return null
    }
    return parsed as Step[]
  }

  const run = async (batched = false) => {
    const parsed = parseSteps()
    if (!parsed) return
    const runController = new AbortController()
    currentRun = runController
    setRunning(true)
    setResult(null)
    const started = performance.now()
    try {
      if (batched) {
        const response = await agent.act({ steps: parsed }, { signal: runController.signal })
        if (!runController.signal.aborted) {
          const elapsed = Math.max(1, Math.round(performance.now() - started))
          setResult({
            ok: response.ok,
            meta: `1 call · ${elapsed} ms`,
            text: JSON.stringify(response, null, 2),
          })
        }
      } else {
        // One act() per step, so the cursor can show each one land.
        const responses = await actSteps(parsed, runController.signal, props.scope?.())
        if (!runController.signal.aborted) {
          const elapsed = Math.max(1, Math.round(performance.now() - started))
          const ok = responses.length === parsed.length && responses.every((r) => r.ok)
          setResult({
            ok,
            meta: `${responses.length} ${responses.length === 1 ? "step" : "steps"} · ${elapsed} ms`,
            text: JSON.stringify(responses.length === 1 ? responses[0] : responses, null, 2),
          })
        }
      }
    } catch (error) {
      if (!runController.signal.aborted) setResult({ ok: false, text: (error as Error).message })
    } finally {
      if (currentRun === runController) {
        currentRun = undefined
        setRunning(false)
        requestAnimationFrame(refresh)
      }
    }
  }

  const triggerAction = async (entry: AgentComponent, action: string) => {
    if (running()) return
    const { step, runNow } = quickStepFor(entry, action)
    if (!runNow) {
      setSteps(JSON.stringify([step], null, 2))
      textareaRef?.focus()
      return
    }
    const runController = new AbortController()
    currentRun = runController
    setRunning(true)
    setResult(null)
    const started = performance.now()
    try {
      const response = await actStep(step, runController.signal, props.scope?.())
      if (!runController.signal.aborted) {
        const elapsed = Math.max(1, Math.round(performance.now() - started))
        setResult({
          ok: response.ok,
          meta: `${step.action} · ${elapsed} ms`,
          text: JSON.stringify(response, null, 2),
        })
      }
    } catch (error) {
      if (!runController.signal.aborted) setResult({ ok: false, text: (error as Error).message })
    } finally {
      if (currentRun === runController) {
        currentRun = undefined
        setRunning(false)
        requestAnimationFrame(refresh)
      }
    }
  }

  return (
    <section class="agent-panel" data-agent-hidden aria-label="Agent view">
      <Collapsible defaultOpen={false}>
        <header class="agent-panel-head">
          <div class="agent-panel-title">
            <CollapsibleTrigger class="agent-panel-toggle">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m6 4 4 4-4 4" />
              </svg>
              <span class={["agent-dot", { live: running() }]} aria-hidden="true" />
              <strong>{props.title ?? "Agent bridge"}</strong>
              <span class="muted"> · {entries().length} {entries().length === 1 ? "control" : "controls"}</span>
            </CollapsibleTrigger>
            <Show when={lastEvent()}>
              {(ev) => (
                <span class={["demo-source", { agent: ev().source === "agent" }]} title="Live from agent.subscribe()">
                  <span class="demo-source-kind">{ev().source}</span>
                  <span>{ev().summary}</span>
                </span>
              )}
            </Show>
          </div>
          <div class="row agent-panel-head-actions">
            <Button variant="ghost" size="sm" aria-pressed={raw() ? "true" : "false"} onClick={() => setRaw(!raw())}>
              {raw() ? "Table" : "JSON"}
            </Button>
            <Button variant="ghost" size="sm" onClick={refresh}>
              Refresh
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
                    class={{ flash: flash() === entry.ref }}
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
                            disabled={running()}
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
            <Button size="sm" variant="accent" onClick={() => run(false)} disabled={running()}>
              {running() ? "Running…" : "Run as agent"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => run(true)} disabled={running()} title="Execute all steps in a single agent.act() call">
              1 call
            </Button>
            <Show when={result()}>
              {(r) => (
                <>
                  <span class={["agent-status", { ok: r().ok }]}>{r().ok ? "ok" : "failed"}</span>
                  <Show when={r().meta}>{(m) => <span class="muted agent-meta">{m()}</span>}</Show>
                </>
              )}
            </Show>
          </div>
          <Show when={result()}>{(r) => <pre class="agent-json agent-result">{r().text}</pre>}</Show>
          </div>
        </div>
        </CollapsiblePanel>
      </Collapsible>
    </section>
  )
}

export { AgentPanel }
