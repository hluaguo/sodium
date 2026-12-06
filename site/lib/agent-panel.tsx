import { createSignal, For, onSettled, Show } from "solid-js"
import type { AgentComponent } from "@ui-sdk/solid/agent"
import { Button } from "@/components/ui/button"
import { agent } from "../agent"
import { actSteps } from "./agent-cursor"

const STATE_KEYS = ["value", "checked", "open", "pending", "disabled"] as const

function stateOf(entry: AgentComponent) {
  const record = entry as Record<string, unknown>
  return STATE_KEYS.filter((key) => key in record).map((key) => `${key}: ${JSON.stringify(record[key])}`)
}

/**
 * What an agent sees on this page, live: the ui-sdk agent bridge snapshot, and
 * a console that sends `act` steps through the same bridge an AI would use.
 */
function AgentPanel(props: { steps: string; title?: string }) {
  const [entries, setEntries] = createSignal<AgentComponent[]>([])
  const [steps, setSteps] = createSignal(() => props.steps)
  const [result, setResult] = createSignal<{ ok: boolean; text: string } | null>(null)
  const [running, setRunning] = createSignal(false)
  const [flash, setFlash] = createSignal<string | null>(null)
  const [raw, setRaw] = createSignal(false)

  // Leave out what the bridge remembers from pages we navigated away from.
  const refresh = () =>
    setEntries(agent.snapshot().filter((e) => e.component !== "more" && e.component !== "closed" && !(e as { offPage?: boolean }).offPage))

  onSettled(() => {
    // Components register as they mount; read once they have.
    const frame = requestAnimationFrame(refresh)
    const unsubscribe = agent.subscribe((change) => {
      queueMicrotask(refresh)
      // Light up the row that changed.
      setFlash(null)
      requestAnimationFrame(() => setFlash(change.ref))
    })
    return () => {
      cancelAnimationFrame(frame)
      unsubscribe()
    }
  })

  const run = async () => {
    let parsed: unknown
    try {
      parsed = JSON.parse(steps())
    } catch (error) {
      setResult({ ok: false, text: `Steps aren't valid JSON: ${(error as Error).message}` })
      return
    }
    if (!Array.isArray(parsed)) {
      setResult({ ok: false, text: "Steps should be an array of { ref, action, args }." })
      return
    }
    setRunning(true)
    setResult(null)
    // One act() per step, so the cursor can show each one land.
    const responses = await actSteps(parsed as never)
    setRunning(false)
    const ok = responses.length === parsed.length && responses.every((r) => r.ok)
    setResult({ ok, text: JSON.stringify(responses.length === 1 ? responses[0] : responses, null, 2) })
    requestAnimationFrame(refresh)
  }

  return (
    <section class="agent-panel" data-agent-hidden aria-label="Agent view">
      <header class="agent-panel-head">
        <div>
          <span class={["agent-dot", { live: running() }]} aria-hidden="true" />
          <strong>{props.title ?? "Agent view"}</strong>
          <span class="muted"> · live from <code>agent.snapshot()</code></span>
        </div>
        <div class="row">
          <Button variant="ghost" size="sm" aria-pressed={raw() ? "true" : "false"} onClick={() => setRaw(!raw())}>
            {raw() ? "Table" : "JSON"}
          </Button>
          <Button variant="ghost" size="sm" onClick={refresh}>
            Refresh
          </Button>
        </div>
      </header>

      <div class="agent-grid">
        <div class="agent-snapshot">
          <Show
            when={!raw()}
            fallback={<pre class="agent-json">{JSON.stringify(entries(), null, 2)}</pre>}
          >
            <ul class="agent-list">
              <For each={entries()} fallback={<li class="muted">No components registered yet.</li>}>
                {(entry) => (
                  <li class={{ flash: flash() === entry.ref }}>
                    <span class="agent-ref">{entry.ref}</span>
                    <span class="agent-kind">{entry.component}</span>
                    <span class="agent-label">{entry.label ?? "(no label)"}</span>
                    <span class="agent-state">{stateOf(entry).join("  ")}</span>
                    <span class="agent-actions">
                      <For each={entry.actions}>{(action) => <code>{action}</code>}</For>
                    </span>
                  </li>
                )}
              </For>
            </ul>
          </Show>
        </div>

        <div class="agent-console">
          <label class="agent-console-label" for="agent-steps">
            <code>agent.act({"{ steps }"})</code>
          </label>
          <textarea
            id="agent-steps"
            spellcheck={false}
            rows={5}
            value={steps()}
            onInput={(event) => setSteps(event.currentTarget.value)}
          />
          <div class="row">
            <Button size="sm" variant="accent" onClick={run} disabled={running()}>
              {running() ? "Running…" : "Run as agent"}
            </Button>
            <Show when={result()}>
              {(r) => <span class={["agent-status", { ok: r().ok }]}>{r().ok ? "ok" : "failed"}</span>}
            </Show>
          </div>
          <Show when={result()}>{(r) => <pre class="agent-json agent-result">{r().text}</pre>}</Show>
        </div>
      </div>
    </section>
  )
}

export { AgentPanel }
