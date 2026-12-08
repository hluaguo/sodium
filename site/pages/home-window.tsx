import { createSignal, For, onSettled, Show } from "solid-js"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { ThinkingIndicator } from "@/components/ui/thinking-indicator"
import { agent } from "../agent"
import { findTarget } from "../lib/agent-cursor"
import { prefersReducedMotion } from "../lib/motion"
import { regions } from "../lib/playground-data"
import { sleep, StageCursor, tokenMs } from "../lib/stage-cursor"
import { introDone } from "./home-vault"

/**
 * The product shot under the hero. A person asks in plain words; an agent
 * works the real settings form through the bridge, and the thread shows each
 * typed call it made. Three exchanges tell the whole story: a task that just
 * works, a delete that waits for a person, and a secret the agent never sees.
 *
 * Visitors can click any scenario tab to jump straight to that proof, or point
 * at / interact with the form to take over immediately.
 */

type Cue = { ref: string; action: string; args: unknown[] }
type Beat = { ask: string } | { call: Cue } | { read: string } | { say: string }
type Status = "run" | "ok" | "guard" | "fail"
type Line =
  | { id: number; kind: "ask"; text: string }
  | { id: number; kind: "call"; text: string; status: Status; note: string }
  | { id: number; kind: "say"; text: string }
type WithoutId<T> = T extends unknown ? Omit<T, "id"> : never
type NewLine = WithoutId<Line>

const SCENARIO_LABELS = ["Configure", "Confirm guard", "Secret"] as const

const SCRIPT: Beat[][] = [
  [
    { ask: "Move Atlas to Asia Pacific and turn on preview deploys." },
    { call: { ref: "Region", action: "setValue", args: ["Asia Pacific"] } },
    { call: { ref: "Preview deploys", action: "setChecked", args: [true] } },
    { call: { ref: "Save", action: "press", args: [] } },
    { say: "Done. Atlas now runs in Asia Pacific with preview deploys on." },
  ],
  [
    { ask: "Now delete the project." },
    { call: { ref: "Delete project", action: "press", args: [] } },
    { say: "Deleting needs a person to confirm, so that button stays yours." },
  ],
  [
    { ask: "What’s our API key?" },
    { read: "API key" },
    { say: "The key is marked secret, so the bridge never shows it to me." },
  ],
]

const INITIAL = { name: "Atlas", region: "eu-central", previews: false, key: "sk_live_4f9a2c1e7b" }

function callText(cue: Cue) {
  const args = cue.args.map((a) => JSON.stringify(a)).join(", ")
  return `${cue.action}(${JSON.stringify(cue.ref)}${args ? `, ${args}` : ""})`
}

function ArrowUpIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M8 13V3M4 7l4-4 4 4" />
    </svg>
  )
}

function HomeWindow() {
  const [name, setName] = createSignal(INITIAL.name)
  const [region, setRegion] = createSignal<string | null>(INITIAL.region)
  const [previews, setPreviews] = createSignal(INITIAL.previews)
  const [key, setKey] = createSignal(INITIAL.key)
  const [note, setNote] = createSignal<string | null>(null)

  const [lines, setLines] = createSignal<Line[]>([])
  const [draft, setDraft] = createSignal("")
  const [mode, setMode] = createSignal<"ready" | "work" | "you">("ready")
  const [activeScene, setActiveScene] = createSignal(0)
  const [clearing, setClearing] = createSignal(false)

  let stage!: HTMLDivElement
  let app!: HTMLDivElement
  let thread!: HTMLOListElement
  let overlay!: HTMLDivElement
  let composer!: HTMLDivElement
  let jumpToScene = (_index: number) => {}
  let nextId = 0

  const touched = () => setNote(null)

  const save = async () => {
    setNote("Saving…")
    await sleep(160)
    setNote("Saved")
  }

  onSettled(() => {
    const cursor = new StageCursor(stage, overlay, "Agent", "solid")
    const ms = (name: string, fallback: number) => tokenMs(stage, name, fallback)
    let run: AbortController | undefined
    let exchange = 0
    let ready = false
    let visible = false
    let person = false
    let resume: ReturnType<typeof setTimeout> | undefined

    const scrollThread = () =>
      requestAnimationFrame(() =>
        thread.scrollTo({ top: thread.scrollHeight, behavior: prefersReducedMotion() ? "auto" : "smooth" }),
      )
    const push = (line: NewLine) => {
      const id = ++nextId
      setLines((list) => [...list, { ...line, id } as Line])
      scrollThread()
      return id
    }
    const patch = (id: number, next: Partial<Line>) => {
      setLines((list) => list.map((line) => (line.id === id ? ({ ...line, ...next } as Line) : line)))
      scrollThread()
    }

    const reset = async (signal: AbortSignal) => {
      if (lines().length) {
        setClearing(true)
        await sleep(ms("--sd-duration", 220), signal)
        setLines([])
        setClearing(false)
      }
      setName(INITIAL.name)
      setRegion(INITIAL.region)
      setPreviews(INITIAL.previews)
      setKey(INITIAL.key)
      setNote(null)
    }

    const ask = async (text: string, signal: AbortSignal) => {
      for (let n = 1; n <= text.length; n++) {
        setDraft(text.slice(0, n))
        await sleep(16, signal)
      }
      await sleep(ms("--sd-duration-slow", 300), signal)
      setDraft("")
      push({ kind: "ask", text })
      await sleep(ms("--sd-duration-scene", 420), signal)
    }

    const say = async (text: string, signal: AbortSignal) => {
      const words = text.split(" ")
      const id = push({ kind: "say", text: words[0] })
      for (let n = 2; n <= words.length; n++) {
        await sleep(36, signal)
        patch(id, { text: words.slice(0, n).join(" ") })
      }
    }

    const call = async (cue: Cue, signal: AbortSignal) => {
      const text = callText(cue)
      const id = push({ kind: "call", text, status: "run", note: "" })
      const el = findTarget(cue.ref, app)
      if (el) {
        await cursor.moveTo(el, text, signal)
        await cursor.click(signal)
      }
      const result = await agent.act({ steps: [cue] }, { signal })
      signal.throwIfAborted()
      const change = result.steps?.[0]?.changes?.[0]
      const message = result.error?.message ?? ""
      const guarded = !result.ok && /person|confirm/i.test(message)
      const status: Status = result.ok ? "ok" : guarded ? "guard" : "fail"
      patch(id, {
        status,
        note: result.ok
          ? change
            ? `${change.key} → ${JSON.stringify(change.value)}`
            : "pressed"
          : guarded
            ? "Waits for a person to confirm"
            : message || "Failed",
      })
      cursor.status(status)
      await sleep(ms("--sd-duration-scene", 420), signal)
      cursor.status(null)
    }

    const read = async (label: string, signal: AbortSignal) => {
      const text = "snapshot()"
      const id = push({ kind: "call", text, status: "run", note: "" })
      const el = findTarget(label, app)
      if (el) await cursor.moveTo(el, text, signal)
      await sleep(ms("--sd-duration", 220), signal)
      const entry = agent.snapshot().find((e) => e.label === label) as { value?: unknown } | undefined
      patch(id, { status: "ok", note: `${label} → ${JSON.stringify(entry?.value ?? null)}` })
      cursor.status("ok")
      await sleep(ms("--sd-duration-scene", 420), signal)
      cursor.status(null)
    }

    const director = async (signal: AbortSignal, freshReset = false) => {
      let first = true
      for (;;) {
        if (exchange === 0 || (first && freshReset)) await reset(signal)
        first = false
        const current = exchange
        setActiveScene(current)
        const beats = SCRIPT[current]
        exchange = (exchange + 1) % SCRIPT.length
        setMode("ready")
        for (const beat of beats) {
          if ("ask" in beat) {
            await ask(beat.ask, signal)
            setMode("work")
          } else if ("call" in beat) await call(beat.call, signal)
          else if ("read" in beat) await read(beat.read, signal)
          else await say(beat.say, signal)
        }
        setMode("ready")
        await sleep(ms("--sd-duration-hold", 900) * (exchange === 0 ? 3 : 1.5), signal)
      }
    }

    const startRun = (freshReset = false) => {
      const controller = new AbortController()
      run = controller
      cursor.idle(null)
      if (!cursor.root.hasAttribute("data-visible")) {
        const c = composer.getBoundingClientRect()
        const s = stage.getBoundingClientRect()
        const k = stage.offsetWidth ? s.width / stage.offsetWidth : 1
        cursor.place((c.right - s.left) / k - 24, (c.top - s.top) / k + 12)
      }
      director(controller.signal, freshReset).catch(() => {})
    }

    const decide = () => {
      const go = ready && visible && !person && document.visibilityState === "visible"
      if (go && !run) {
        startRun(false)
      } else if (!go && run) {
        run.abort()
        run = undefined
        setDraft("")
        setMode(person ? "you" : "ready")
        if (person) cursor.idle("Paused")
      }
    }

    jumpToScene = (index: number) => {
      clearTimeout(resume)
      person = false
      run?.abort()
      run = undefined
      setDraft("")
      exchange = index
      setActiveScene(index)
      if (ready) startRun(true)
    }

    const isSceneControl = (target: EventTarget | null) => !!(target as Element | null)?.closest?.(".win-scenes")

    const takeOver = (event?: Event) => {
      if (event && isSceneControl(event.target)) return
      clearTimeout(resume)
      person = true
      decide()
    }
    const handBack = (delay: number) => {
      clearTimeout(resume)
      resume = setTimeout(() => {
        if (app.matches(":hover") || app.contains(document.activeElement)) return
        person = false
        decide()
      }, delay)
    }
    const onAppEnter = (event: PointerEvent) => {
      if (event.pointerType === "mouse") takeOver(event)
    }
    const onAppLeave = (event: PointerEvent) => {
      if (event.pointerType === "mouse") handBack(ms("--sd-duration-hold", 900) * 1.5)
    }
    const onAppDown = (event: PointerEvent) => {
      takeOver(event)
      handBack(ms("--sd-duration-hold", 900) * 5)
    }
    const onFocusOut = (event: FocusEvent) => {
      if (!app.contains(event.relatedTarget as Node | null)) handBack(ms("--sd-duration-hold", 900))
    }
    const onVisibility = () => decide()

    app.addEventListener("pointerenter", onAppEnter)
    app.addEventListener("pointerleave", onAppLeave)
    app.addEventListener("pointerdown", onAppDown)
    app.addEventListener("focusin", takeOver)
    app.addEventListener("focusout", onFocusOut)
    document.addEventListener("visibilitychange", onVisibility)
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.4
        decide()
      },
      { threshold: [0, 0.4, 1] },
    )
    io.observe(stage)
    let alive = true
    void introDone.then(() => {
      if (!alive) return
      ready = true
      decide()
    })

    return () => {
      alive = false
      run?.abort()
      clearTimeout(resume)
      io.disconnect()
      cursor.destroy()
      app.removeEventListener("pointerenter", onAppEnter)
      app.removeEventListener("pointerleave", onAppLeave)
      app.removeEventListener("pointerdown", onAppDown)
      app.removeEventListener("focusin", takeOver)
      app.removeEventListener("focusout", onFocusOut)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  })

  return (
    <div class="home-window" ref={stage} role="group" aria-label="An agent at work on a settings form">
      <div class="win-chat" data-agent-hidden>
        <div class="win-chat-head">
          <strong>Agent</strong>
          <span class="win-mode" data-mode={mode()}>
            <Show when={mode() === "work"} fallback={mode() === "you" ? "Your turn" : "Ready"}>
              <ThinkingIndicator label="Working" />
            </Show>
          </span>
        </div>
        <div class="win-scenes" role="group" aria-label="Agent scenarios">
          <For each={SCENARIO_LABELS}>
            {(label, i) => (
              <button
                type="button"
                class="win-scene-btn"
                aria-pressed={activeScene() === i() ? "true" : "false"}
                onClick={() => jumpToScene(i())}
              >
                {label}
              </button>
            )}
          </For>
        </div>
        <ol class="win-thread" ref={thread} data-clearing={clearing() ? "" : undefined}>
          <For each={lines()} keyed={(line) => line.id}>
            {(line) => (
              <li class={`win-line win-${line().kind}`} data-status={line().kind === "call" ? (line() as { status: Status }).status : undefined}>
                <Show when={line().kind === "call"} fallback={<p>{(line() as { text: string }).text}</p>}>
                  <span class="win-glyph" aria-hidden="true" />
                  <code class="win-code">{(line() as { text: string }).text}</code>
                  <span class="win-note">{(line() as { note: string }).note}</span>
                </Show>
              </li>
            )}
          </For>
        </ol>
        <div class="win-composer" ref={composer} data-typing={draft() ? "" : undefined} aria-hidden="true">
          <span>{draft() || "Ask the agent"}</span>
          <span class="win-send">
            <ArrowUpIcon />
          </span>
        </div>
      </div>

      <div class="win-app" ref={app}>
        <div class="win-app-head" data-agent-hidden>
          <strong>Project settings</strong>
          <span class="win-app-note" aria-live="polite">
            {note() ?? "Take over anytime"}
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
