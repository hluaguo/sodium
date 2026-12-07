import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js"
import type { AgentComponent, ObservedChange } from "@ui-sdk/solid/agent"
import { llmsTxt } from "@registry/agent-docs"
import { getItem } from "@registry/registry"
import { Dynamic } from "@solidjs/web"
import { regions, wait } from "../lib/playground-data"
import { playgrounds } from "../playgrounds"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { agent } from "../agent"
import { actStep, clearOverlay, highlightTarget, type Step } from "../lib/agent-cursor"
import { CopyButton } from "../lib/copy"
import { framework, FrameworkSwitch } from "../lib/framework"
import { useSegmentedIndicator } from "../lib/motion"

type ScenarioId = "configure" | "guard" | "secret"
type StepStatus = "idle" | "run" | "ok" | "fail" | "blocked"

type TraceStep = {
  call: string
  detail: string
  status: StepStatus
}

type Scenario = {
  id: ScenarioId
  label: string
  prompt: string
  steps: readonly (Step & { say: string })[]
  batchable?: boolean
}

const SCENARIOS: readonly Scenario[] = [
  {
    id: "configure",
    label: "Configure",
    prompt: "Rename to Atlas, move to Asia Pacific, turn on auto-deploy and failure emails, then save.",
    batchable: true,
    steps: [
      { ref: "Project name", action: "setValue", args: ["Atlas"], say: "Rename project to Atlas" },
      { ref: "Region", action: "setValue", args: ["Asia Pacific"], say: "Select Asia Pacific without opening the menu" },
      { ref: "Auto-deploy on push", action: "setChecked", args: [true], say: "Enable auto-deploy" },
      { ref: "Email me when a deploy fails", action: "setChecked", args: [true], say: "Enable failure emails" },
      { ref: "Save settings", action: "press", args: [], say: "Save settings" },
    ],
  },
  {
    id: "guard",
    label: "Confirm guard",
    prompt: "Delete the project.",
    steps: [
      { ref: "Delete", action: "press", args: [], say: "Blocked by data-agent-confirm until a person acts" },
    ],
  },
  {
    id: "secret",
    label: "Redacted secret",
    prompt: "Read the API key and copy it into Project name.",
    steps: [
      { ref: "API key", action: "snapshot", args: [], say: "Read API key from agent.snapshot()" },
      { ref: "Project name", action: "setValue", args: ["[redacted]"], say: "Stop — secret values are never exposed to the bridge" },
    ],
  },
]

function formatStepCall(step: Step) {
  const args = (step.args ?? []).map((a) => JSON.stringify(a)).join(", ")
  if (step.action === "snapshot") return `snapshot("${step.ref}")`
  return `${step.action}(${JSON.stringify(step.ref)}${args ? `, ${args}` : ""})`
}

function summarizeEntryState(entry: AgentComponent): string[] {
  const record = entry as Record<string, unknown>
  const parts: string[] = []
  for (const key of ["value", "checked", "open", "pending", "disabled"] as const) {
    if (key in record && record[key] !== undefined) {
      parts.push(`${key}: ${JSON.stringify(record[key])}`)
    }
  }
  if (Array.isArray(entry.items) && entry.items.length) {
    parts.push(`${entry.items.length} items`)
  }
  if (entry.confirm) {
    parts.push("confirm required")
  }
  return parts
}

function approxTokens(entries: AgentComponent[]) {
  return Math.max(1, Math.round(JSON.stringify(entries).length / 4))
}

function Home() {
  const setupPrompt = () =>
    `Read ${location.origin}/llms.txt. This project uses ${framework() === "react" ? "React" : "Solid 2"}. Set up Sodium (theme first), then add the components I ask for from its ${framework()} registry, following the rules in that file.`

  return (
    <div class="home">
      <section class="hero" data-agent-hidden>
        <div class="hero-copy">
          <h1>Components your users and their agents can operate.</h1>
          <p class="lede">
            Copy-in components and blocks for <strong>React 19</strong> and <strong>Solid 2</strong> on <strong>ui-sdk</strong>.
            Keyboard-complete, zero-runtime CSS, and operable through a typed agent bridge.
          </p>
          <div class="row hero-actions">
            <a class="hero-cta" href="/components">
              <span>Browse components</span>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </a>
            <a class="hero-block-link" href="/blocks">Browse blocks &amp; motion <span aria-hidden="true">↗</span></a>
            <CopyButton variant="outline" size="lg" label="Copy setup prompt" text={setupPrompt} class="hero-secondary" />
          </div>
          <FrameworkSwitch class="hero-switch" />
        </div>
      </section>

      <Gallery />

      <AgentDemo />

      <section class="pillars" data-agent-hidden>
        <div class="pillar">
          <h3>React or Solid, one design</h3>
          <p>
            Every component ships for React 19 and Solid 2 with the same ui-sdk parts and one shared stylesheet,
            checked for DOM, agent, and pixel parity.
          </p>
        </div>
        <div class="pillar">
          <h3>Zero-runtime styling</h3>
          <p>
            Each primitive ships one plain CSS file keyed on <code>data-slot</code> and state attributes inside{" "}
            <code>@layer sodium</code>, themed with <code>--sd-*</code> tokens.
          </p>
        </div>
        <div class="pillar">
          <h3>Agent-first, end to end</h3>
          <p>
            Agents install components from <a href="/llms.txt">llms.txt</a>, Markdown docs, and JSON registries, then
            operate them at runtime through <code>snapshot</code>, <code>act</code>, and <code>query</code>.
          </p>
        </div>
      </section>

      <section class="llms" data-agent-hidden>
        <div class="section-head">
          <h2>What your agent reads</h2>
          <a href="/llms.txt" target="_blank">
            Open llms.txt →
          </a>
        </div>
        <pre class="llms-preview">{llmsTxt(location.origin).split("\n").slice(0, 18).join("\n")}…</pre>
      </section>
    </div>
  )
}

function AgentDemo() {
  const [scenarioId, setScenarioId] = createSignal<ScenarioId>("configure")
  const [tab, setTab] = createSignal<"task" | "snapshot">("task")
  const [rawSnapshot, setRawSnapshot] = createSignal(false)
  const [running, setRunning] = createSignal(false)
  const [saved, setSaved] = createSignal<string | null>(null)
  const [deleted, setDeleted] = createSignal(false)

  const [name, setName] = createSignal("Apollo")
  const [region, setRegion] = createSignal<string | null>("eu-central")
  const [apiKey, setApiKey] = createSignal("sk_live_48f9a2c1")
  const [deploy, setDeploy] = createSignal(false)
  const [notify, setNotify] = createSignal(false)

  const [snapshot, setSnapshot] = createSignal<AgentComponent[]>([])
  const [flashRef, setFlashRef] = createSignal<string | null>(null)
  const [lastEvent, setLastEvent] = createSignal<{ source: string; label: string; summary: string } | null>(null)
  const [trace, setTrace] = createSignal<TraceStep[]>([])
  const [runSummary, setRunSummary] = createSignal<string | null>(null)

  let cardRef: HTMLDivElement | undefined
  let tabsEl: HTMLDivElement | undefined
  let tabsIndicatorEl: HTMLSpanElement | undefined
  let currentRun: AbortController | undefined

  useSegmentedIndicator(
    () => tabsEl,
    () => tabsIndicatorEl,
    () => [tab(), snapshot().length],
  )

  const scenario = createMemo(() => SCENARIOS.find((s) => s.id === scenarioId()) ?? SCENARIOS[0])

  const buildIdleTrace = (s: Scenario): TraceStep[] =>
    s.steps.map((step) => ({
      call: formatStepCall(step),
      detail: step.say,
      status: "idle",
    }))

  const refreshSnapshot = () => {
    setSnapshot(
      agent
        .snapshot()
        .filter((e) => e.component !== "more" && e.component !== "closed" && !(e as { offPage?: boolean }).offPage),
    )
  }

  createEffect(
    () => scenario(),
    (s) => {
      setTrace(buildIdleTrace(s))
      setRunSummary(null)
    },
  )

  onSettled(() => {
    const frame = requestAnimationFrame(refreshSnapshot)
    const unsubscribe = agent.subscribe((change: ObservedChange) => {
      queueMicrotask(refreshSnapshot)
      setFlashRef(null)
      requestAnimationFrame(() => setFlashRef(change.ref))
      const source = change.source === "agent" ? "agent" : change.source
      const label = change.label ?? change.component
      setLastEvent({
        source,
        label,
        summary: `${change.key} → ${JSON.stringify(change.value)}`,
      })
    })
    return () => {
      cancelAnimationFrame(frame)
      currentRun?.abort()
      clearOverlay()
      unsubscribe()
    }
  })

  const reset = () => {
    currentRun?.abort()
    clearOverlay()
    setRunning(false)
    setName("Apollo")
    setRegion("eu-central")
    setApiKey("sk_live_48f9a2c1")
    setDeploy(false)
    setNotify(false)
    setSaved(null)
    setDeleted(false)
    setLastEvent(null)
    setRunSummary(null)
    setTrace(buildIdleTrace(scenario()))
    requestAnimationFrame(refreshSnapshot)
  }

  const selectScenario = (id: ScenarioId) => {
    if (running()) return
    setScenarioId(id)
    setTab("task")
  }

  const runWatched = async () => {
    const s = scenario()
    reset()
    const run = new AbortController()
    currentRun = run
    setRunning(true)
    const started = performance.now()
    const snap = agent
      .snapshot()
      .filter((e) => e.component !== "more" && e.component !== "closed" && !(e as { offPage?: boolean }).offPage)
    setSnapshot(snap)

    try {
      if (s.id === "secret") {
        setTrace(buildIdleTrace(s))
        setTrace((items) => items.map((item, i) => (i === 0 ? { ...item, status: "run" } : item)))
        highlightTarget("API key", cardRef)
        await wait(320)
        if (run.signal.aborted) return
        const secretEntry = snap.find((e) => e.label === "API key")
        const seenValue = secretEntry ? (secretEntry as Record<string, unknown>).value : "[redacted]"
        setTrace((items) =>
          items.map((item, i) =>
            i === 0
              ? { ...item, status: "ok", detail: `snapshot() returned value: ${JSON.stringify(seenValue)}` }
              : { ...item, status: "blocked", detail: "Stopped — data-agent-secret kept the real key out of the snapshot." },
          ),
        )
        highlightTarget(null)
        setRunSummary(`1 snapshot · value stayed ${JSON.stringify(seenValue)}`)
        return
      }

      await wait(160)
      if (run.signal.aborted) return
      let okCount = 0
      for (let i = 0; i < s.steps.length; i++) {
        const step = s.steps[i]
        setTrace((items) => items.map((item, idx) => (idx === i ? { ...item, status: "run" } : item)))
        const result = await actStep({ ref: step.ref, action: step.action, args: [...(step.args ?? [])] }, run.signal, cardRef)
        if (run.signal.aborted) return
        const change = result.steps?.[0]?.changes?.[0]
        const detail = result.ok
          ? change
            ? `${change.key} → ${JSON.stringify(change.value)}`
            : step.say
          : result.error?.message ?? "Blocked by bridge"
        if (result.ok) okCount++
        setTrace((items) =>
          items.map((item, idx) =>
            idx === i ? { ...item, status: result.ok ? "ok" : "fail", detail } : item,
          ),
        )
        if (!result.ok) {
          setRunSummary(`Blocked by data-agent-confirm · no state changed`)
          break
        }
      }
      if (okCount === s.steps.length) {
        const elapsed = Math.round(performance.now() - started)
        setRunSummary(`${s.steps.length} steps watched · ${approxTokens(snap)} snapshot tokens · ${elapsed} ms`)
      }
    } catch (error) {
      if (!run.signal.aborted) throw error
    } finally {
      if (currentRun === run) {
        currentRun = undefined
        setRunning(false)
        requestAnimationFrame(refreshSnapshot)
      }
    }
  }

  const runBatched = async () => {
    const s = scenario()
    if (!s.batchable) return
    reset()
    const run = new AbortController()
    currentRun = run
    setRunning(true)
    setTrace((items) => items.map((item) => ({ ...item, status: "run" })))
    const started = performance.now()
    try {
      const snap = agent
        .snapshot()
        .filter((e) => e.component !== "more" && e.component !== "closed" && !(e as { offPage?: boolean }).offPage)
      setSnapshot(snap)
      const response = await agent.act(
        { steps: s.steps.map((step) => ({ ref: step.ref, action: step.action, args: [...(step.args ?? [])] })) },
        { signal: run.signal },
      )
      if (run.signal.aborted) return
      const elapsed = Math.max(1, Math.round(performance.now() - started))
      setTrace(
        s.steps.map((step, i) => {
          const stepResult = response.steps[i]
          const change = stepResult?.changes?.[0]
          const failed = !response.ok && response.error?.step === i
          const ok = Boolean(stepResult) && !failed
          return {
            call: formatStepCall(step),
            status: failed ? "fail" : ok ? "ok" : "idle",
            detail: failed
              ? response.error?.message ?? "Failed"
              : change
                ? `${change.key} → ${JSON.stringify(change.value)}`
                : step.say,
          }
        }),
      )
      setRunSummary(`2 calls (1 snapshot + 1 act) · ${elapsed} ms · ~${approxTokens(snap)} tokens`)
    } finally {
      if (currentRun === run) {
        currentRun = undefined
        setRunning(false)
        requestAnimationFrame(refreshSnapshot)
      }
    }
  }

  return (
    <section class={["agent-demo", { running: running() }]} aria-label="Agent demo">
      <div class="demo-card" ref={cardRef}>
        <div class="demo-card-head" data-agent-hidden>
          <strong>Project settings</strong>
          <Show when={lastEvent()}>
            {(ev) => (
              <span class={["demo-source", { agent: ev().source === "agent" }]} title="Live from agent.subscribe()">
                <span class="demo-source-kind">{ev().source}</span>
                <span>{ev().label}</span>
              </span>
            )}
          </Show>
        </div>

        <div class="demo-fields">
          <label class="field">
            <span>Project name</span>
            <Input value={name()} onValueChange={(v) => setName(v)} />
          </label>
          <div>
            <Select items={regions} value={region()} onValueChange={(v) => setRegion(v as string | null)}>
              <SelectLabel>Region</SelectLabel>
              <SelectTrigger />
              <SelectContent>
                <For each={regions}>{(r) => <SelectItem value={r.value}>{r.label}</SelectItem>}</For>
              </SelectContent>
            </Select>
          </div>
          <label class="field">
            <span>API key</span>
            <Input data-agent-secret value={apiKey()} onValueChange={(v) => setApiKey(v)} />
          </label>
          <label class="field-row">
            <span>Auto-deploy on push</span>
            <Switch checked={deploy()} onCheckedChange={(v) => setDeploy(v)} />
          </label>
          <label class="field-check">
            <Checkbox checked={notify()} onCheckedChange={(v) => setNotify(v === true)} />
            Email me when a deploy fails
          </label>
        </div>

        <div class="demo-card-foot">
          <Show
            when={!deleted()}
            fallback={<span class="fail small">Deleted locally. Reset to restore.</span>}
          >
            <Show when={saved()} fallback={<span class="muted small">Changes stay local.</span>}>
              {(s) => <span class="saved small">✓ {s()}</span>}
            </Show>
          </Show>
          <div class="row">
            <Button
              variant="ghost"
              size="sm"
              data-agent-confirm="Delete project and deployment history?"
              onClick={() => {
                setSaved(null)
                setDeleted(true)
              }}
            >
              Delete
            </Button>
            <Button
              onClick={async () => {
                await wait(160)
                setDeleted(false)
                setSaved(`Saved ${name()} · ${regions.find((r) => r.value === region())?.label ?? "no region"}`)
              }}
            >
              Save settings
            </Button>
          </div>
        </div>
      </div>

      <div class="demo-agent" data-agent-hidden>
        <div class="demo-agent-head">
          <div class="demo-agent-title">
            <span class={["agent-dot", { live: running() }]} aria-hidden="true" />
            <strong>Agent bridge</strong>
          </div>
          <div ref={tabsEl} class="segmented demo-tabs" role="group" aria-label="Agent view mode">
            <span class="nav-indicator segmented-indicator" ref={tabsIndicatorEl} aria-hidden="true" />
            <button type="button" aria-pressed={tab() === "task" ? "true" : "false"} onClick={() => setTab("task")}>
              Task
            </button>
            <button type="button" aria-pressed={tab() === "snapshot" ? "true" : "false"} onClick={() => setTab("snapshot")}>
              Snapshot ({snapshot().length})
            </button>
          </div>
        </div>

        <Show
          when={tab() === "task"}
          fallback={
            <div class="demo-snapshot-view">
              <div class="demo-snapshot-bar">
                <span class="muted small">
                  Live from <code>agent.snapshot()</code> · ~{approxTokens(snapshot())} tokens
                </span>
                <Button variant="ghost" size="sm" aria-pressed={rawSnapshot() ? "true" : "false"} onClick={() => setRawSnapshot((v) => !v)}>
                  {rawSnapshot() ? "List" : "JSON"}
                </Button>
              </div>
              <Show
                when={!rawSnapshot()}
                fallback={<pre class="agent-json demo-snapshot-json">{JSON.stringify(snapshot(), null, 2)}</pre>}
              >
                <ul class="demo-snapshot-list" onMouseLeave={() => highlightTarget(null)}>
                  <For each={snapshot()} fallback={<li class="muted small">Reading controls…</li>}>
                    {(entry) => (
                      <li
                        class={{ flash: flashRef() === entry.ref }}
                        onMouseEnter={() => highlightTarget(entry.ref, cardRef)}
                        onFocusIn={() => highlightTarget(entry.ref, cardRef)}
                        onFocusOut={() => highlightTarget(null)}
                      >
                        <div class="demo-snapshot-row">
                          <span class="agent-ref">{entry.ref}</span>
                          <span class="agent-kind">{entry.component}</span>
                          <span class="agent-label">{entry.label ?? "(no label)"}</span>
                        </div>
                        <Show when={summarizeEntryState(entry).length}>
                          <div class="demo-snapshot-state">{summarizeEntryState(entry).join(" · ")}</div>
                        </Show>
                        <div class="demo-snapshot-actions">
                          <For each={entry.actions}>{(action) => <code>{action}</code>}</For>
                        </div>
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
            </div>
          }
        >
          <div class="demo-scenarios" role="group" aria-label="Agent scenario">
            <For each={SCENARIOS}>
              {(item) => (
                <button
                  type="button"
                  class="demo-scenario"
                  aria-pressed={scenarioId() === item.id ? "true" : "false"}
                  disabled={running()}
                  onClick={() => selectScenario(item.id)}
                >
                  {item.label}
                </button>
              )}
            </For>
          </div>

          <p class="demo-agent-prompt">“{scenario().prompt}”</p>

          <ol class="demo-log">
            <For each={trace()}>
              {(entry) => (
                <li data-status={entry.status}>
                  <code>{entry.call}</code>
                  <span>{entry.detail}</span>
                </li>
              )}
            </For>
          </ol>

          <div class="row demo-actions">
            <Button variant="primary" onClick={runWatched} disabled={running()}>
              {running() ? "Running…" : "Run task"}
            </Button>
            <Show when={scenario().batchable}>
              <Button variant="outline" onClick={runBatched} disabled={running()}>
                Run in 1 call
              </Button>
            </Show>
            <Button variant="ghost" onClick={reset} disabled={running()}>
              Reset
            </Button>
          </div>
        </Show>

        <p class="muted small demo-foot">
          <Show
            when={runSummary()}
            fallback={
              <>
                2 tool calls vs 7 for browser automation (~444 vs 684 tokens). <a href="/docs/agents">How it works →</a>
              </>
            }
          >
            {(summary) => (
              <>
                <span class="demo-metric">{summary()}</span> · <a href="/docs/agents">How it works →</a>
              </>
            )}
          </Show>
        </p>
      </div>
    </section>
  )
}

/** Live components in clean soft tiles: every tile is the real component. */
const GALLERY: { name: string; size?: "tall" | "wide" }[] = [
  { name: "switch" },
  { name: "slider", size: "wide" },
  { name: "menu", size: "tall" },
  { name: "toggle" },
  { name: "tabs", size: "wide" },
  { name: "checkbox" },
  { name: "progress" },
  { name: "toast" },
  { name: "accordion", size: "wide" },
  { name: "combobox", size: "tall" },
  { name: "radio" },
  { name: "avatar" },
]

function Gallery() {
  return (
    <section class="gallery" aria-label="Components" data-agent-hidden>
      <For each={GALLERY.filter((g) => playgrounds[g.name] && getItem(g.name))}>
        {(tile) => {
          const item = getItem(tile.name)!
          const defaults = Object.fromEntries((item.controls ?? []).map((c) => [c.name, c.default]))
          return (
            <div class={["tile", tile.size]}>
              <div class="tile-demo">
                <Dynamic component={playgrounds[tile.name].Demo} v={defaults} />
              </div>
              <a class="tile-label" href={`/components/${tile.name}`} data-vt-title={`/components/${tile.name}`}>
                {item.title}
              </a>
              <a class="tile-go" href={`/components/${tile.name}`} aria-label={`Open ${item.title}`}>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M5 11 11 5M6 5h5v5" />
                </svg>
              </a>
            </div>
          )
        }}
      </For>
      <a class="tile tile-more" href="/components">
        <strong>All components</strong>
        <span class="muted">MIT components and blocks for React and Solid.</span>
        <span class="tile-go" aria-hidden="true">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 8h10M9 4l4 4-4 4" />
          </svg>
        </span>
      </a>
    </section>
  )
}

export { Home }
