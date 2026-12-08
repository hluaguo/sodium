import { createSignal, For, onSettled, Show } from "solid-js"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { ThinkingIndicator } from "@/components/ui/thinking-indicator"
import { agent } from "../agent"
import { findTarget } from "../lib/agent-cursor"
import { prefersReducedMotion, useSegmentedIndicator } from "../lib/motion"
import { regions } from "../lib/playground-data"
import { sleep, StageCursor, tokenMs } from "../lib/stage-cursor"

type Cue = { ref: string; action: string; args: unknown[] }
type Scenario = { label: string; ask: string; calls?: Cue[]; read?: string; say?: string }
type Status = "run" | "ok" | "guard" | "fail"
type Line =
  | { id: number; kind: "ask" | "say"; text: string }
  | { id: number; kind: "call"; text: string; status: Status; note: string }

const SCENARIOS: Scenario[] = [
  {
    label: "Configure",
    ask: "Move Atlas to Asia Pacific and enable preview deploys.",
    calls: [
      { ref: "Region", action: "setValue", args: ["Asia Pacific"] },
      { ref: "Preview deploys", action: "setChecked", args: [true] },
      { ref: "Save", action: "press", args: [] },
    ],
    say: "Settings saved.",
  },
  {
    label: "Approval",
    ask: "Delete the project.",
    calls: [{ ref: "Delete project", action: "press", args: [] }],
  },
  {
    label: "Secret",
    ask: "What’s our API key?",
    read: "API key",
  },
]
const INITIAL = { name: "Atlas", region: "eu-central", previews: false, key: "demo_key_4f9a2c1e7b" }

function callText(cue: Cue) {
  const args = cue.args.map((a) => JSON.stringify(a)).join(", ")
  return `${cue.action}(${JSON.stringify(cue.ref)}${args ? `, ${args}` : ""})`
}

/** One user-initiated example at a time; the real form remains usable. */
function HomeWindow() {
  const [name, setName] = createSignal(INITIAL.name)
  const [region, setRegion] = createSignal<string | null>(INITIAL.region)
  const [previews, setPreviews] = createSignal(INITIAL.previews)
  const [key, setKey] = createSignal(INITIAL.key)
  const [note, setNote] = createSignal<string | null>(null)
  const [lines, setLines] = createSignal<Line[]>([])
  const [running, setRunning] = createSignal(false)
  const [activeScene, setActiveScene] = createSignal(0)
  let scenes: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => scenes,
    () => indicator,
    activeScene,
  )
  let stage!: HTMLDivElement
  let app!: HTMLDivElement
  let thread!: HTMLOListElement
  let overlay!: HTMLDivElement
  let start = (_index: number) => {}
  let stop = () => {}
  let nextId = 0
  let saveRevision = 0
  const touched = () => {
    saveRevision++
    setNote(null)
  }
  const save = async () => {
    const revision = ++saveRevision
    setNote("Saving…")
    await sleep(tokenMs(stage, "--sd-duration-fast", 150))
    if (revision === saveRevision) setNote("Saved")
  }

  onSettled(() => {
    const cursor = new StageCursor(stage, overlay, "Agent", "solid")
    let run: AbortController | undefined

    const pause = (signal: AbortSignal) =>
      sleep(prefersReducedMotion() ? 0 : tokenMs(stage, "--sd-duration", 220), signal)

    const scrollThread = () =>
      requestAnimationFrame(() => {
        thread.scrollTo({ top: thread.scrollHeight, behavior: "instant" })
      })

    const push = (line: Line) => {
      setLines((list) => [...list, line])
      scrollThread()
    }
    const patch = (id: number, status: Status, note: string) => {
      setLines((list) =>
        list.map((line) => (line.id === id && line.kind === "call" ? { ...line, status, note } : line)),
      )
      scrollThread()
    }

    const call = async (cue: Cue, signal: AbortSignal) => {
      const id = ++nextId
      push({ id, kind: "call", text: callText(cue), status: "run", note: "" })
      const el = findTarget(cue.ref, app)
      if (el) {
        await cursor.moveTo(el, "", signal)
        await cursor.click(signal)
      }
      const result = await agent.act({ steps: [cue] }, { signal })
      signal.throwIfAborted()
      const message = result.error?.message ?? ""
      const guarded = !result.ok && /person|confirm/i.test(message)
      const status: Status = result.ok ? "ok" : guarded ? "guard" : "fail"
      patch(id, status, result.ok ? "" : guarded ? "Requires confirmation" : message || "Failed")
      cursor.status(status)
      await pause(signal)
      cursor.status(null)
      return result.ok || guarded
    }

    const read = async (label: string, signal: AbortSignal) => {
      const id = ++nextId
      push({ id, kind: "call", text: "snapshot()", status: "run", note: "" })
      const el = findTarget(label, app)
      if (el) await cursor.moveTo(el, "", signal)
      const entry = agent.snapshot().find((e) => e.label === label) as { value?: unknown } | undefined
      const redacted = !!entry && (entry.value === "[redacted]" || entry.value == null)
      patch(id, redacted ? "ok" : "fail", redacted ? `${label}: hidden` : "Secret redaction could not be verified")
      await pause(signal)
      return redacted
    }

    stop = () => {
      if (!run) return
      run.abort()
      run = undefined
      setRunning(false)
      setLines((list) =>
        list.map((line) =>
          line.kind === "call" && line.status === "run" ? { ...line, status: "fail", note: "Stopped" } : line,
        ),
      )
      cursor.status(null)
      cursor.hide()
    }

    start = (index: number) => {
      stop()
      const controller = new AbortController()
      run = controller
      const scenario = SCENARIOS[index]
      setActiveScene(index)
      setRunning(true)
      setLines([{ id: ++nextId, kind: "ask", text: scenario.ask }])
      // Always demonstrate against the same local fixture.
      setName(INITIAL.name)
      setRegion(INITIAL.region)
      setPreviews(INITIAL.previews)
      setKey(INITIAL.key)
      touched()
      const origin = stage.querySelector(".win-scenes")!.getBoundingClientRect()
      const bounds = stage.getBoundingClientRect()
      cursor.place(origin.right - bounds.left - 24, origin.bottom - bounds.top + 12)
      void (async () => {
        const signal = controller.signal
        try {
          await pause(signal)
          let ok = true
          for (const cue of scenario.calls ?? []) {
            ok = await call(cue, signal)
            if (!ok) break
          }
          if (scenario.read) ok = await read(scenario.read, signal)
          signal.throwIfAborted()
          if (ok && scenario.say) push({ id: ++nextId, kind: "say", text: scenario.say })
        } catch (error) {
          if (!signal.aborted) push({ id: ++nextId, kind: "say", text: "The demo could not complete." })
        } finally {
          if (run === controller) {
            run = undefined
            setRunning(false)
            cursor.hide()
          }
        }
      })()
    }

    const takeOver = () => stop()
    const visibility = () => {
      if (document.visibilityState !== "visible") stop()
    }
    app.addEventListener("pointerdown", takeOver, { capture: true })
    app.addEventListener("keydown", takeOver, { capture: true })
    document.addEventListener("visibilitychange", visibility)
    return () => {
      run?.abort()
      saveRevision++
      cursor.destroy()
      app.removeEventListener("pointerdown", takeOver, { capture: true })
      app.removeEventListener("keydown", takeOver, { capture: true })
      document.removeEventListener("visibilitychange", visibility)
    }
  })

  return (
    <div class="home-window" ref={stage} role="group" aria-label="An agent at work on a settings form">
      <div class="win-chat" data-agent-hidden>
        <div class="win-chat-head">
          <strong>Agent demo</strong>
          <span class="win-mode" role="status">
            <Show when={running()}>
              <ThinkingIndicator label="Working" />
            </Show>
          </span>
          <button
            type="button"
            class="win-stop"
            aria-label="Stop agent demo"
            hidden={!running()}
            onClick={() => stop()}
          >
            Stop
          </button>
        </div>
        <div class="win-scenes" ref={scenes} role="group" aria-label="Agent scenarios">
          <span class="nav-indicator" aria-hidden="true" ref={indicator} />
          <For each={SCENARIOS}>
            {(scenario, i) => (
              <button
                type="button"
                class="win-scene-btn"
                aria-pressed={activeScene() === i() ? "true" : "false"}
                onClick={() => start(i())}
              >
                {scenario.label}
              </button>
            )}
          </For>
        </div>
        <ol class="win-thread" ref={thread} aria-live="polite">
          <Show when={!lines().length}>
            <li class="win-ask">{SCENARIOS[activeScene()].ask}</li>
            <li class="win-hint">Choose a scenario to run it.</li>
          </Show>
          <For each={lines()} keyed={(line) => line.id}>
            {(line) => (
              <li
                class={`win-line win-${line().kind}`}
                data-status={line().kind === "call" ? (line() as { status: Status }).status : undefined}
              >
                <Show when={line().kind === "call"} fallback={<p>{line().text}</p>}>
                  <span
                    class="win-glyph"
                    role="img"
                    aria-label={
                      (line() as { status: Status }).status === "run"
                        ? "Running"
                        : (line() as { status: Status }).status === "ok"
                          ? "Succeeded"
                          : (line() as { status: Status }).status === "guard"
                            ? "Confirmation required"
                            : "Stopped or failed"
                    }
                  />
                  <code class="win-code">{line().text}</code>
                  <span class="win-note">{(line() as { note: string }).note}</span>
                </Show>
              </li>
            )}
          </For>
        </ol>
      </div>
      <div class="win-app" ref={app}>
        <div class="win-app-head" data-agent-hidden>
          <strong>Project settings</strong>
          <span class="win-app-note" aria-live="polite">
            {note()}
          </span>
        </div>
        <div class="win-fields">
          <label class="win-row">
            <span>Project name</span>
            <Input
              value={name()}
              onValueChange={(v) => {
                setName(v)
                touched()
              }}
            />
          </label>
          <div class="win-row">
            <Select
              items={regions}
              value={region()}
              onValueChange={(v) => {
                setRegion(v as string | null)
                touched()
              }}
            >
              <SelectLabel>Region</SelectLabel>
              <SelectTrigger />
              <SelectContent>
                <For each={regions}>{(r) => <SelectItem value={r.value}>{r.label}</SelectItem>}</For>
              </SelectContent>
            </Select>
          </div>
          <label class="win-row">
            <span>Preview deploys</span>
            <Switch
              checked={previews()}
              onCheckedChange={(on) => {
                setPreviews(on)
                touched()
              }}
            />
          </label>
          <label class="win-row">
            <span>API key</span>
            <Input
              type="password"
              data-agent-secret
              value={key()}
              onValueChange={(v) => {
                setKey(v)
                touched()
              }}
            />
          </label>
        </div>
        <div class="win-app-foot">
          <Button
            variant="ghost"
            data-agent-confirm="Delete Atlas and its deployment history?"
            onClick={() => setNote("Deleted by you")}
          >
            Delete project
          </Button>
          <Button onClick={save}>Save</Button>
        </div>
      </div>
      <div class="stage-overlay" ref={overlay} aria-hidden="true" />
    </div>
  )
}

export { HomeWindow }
