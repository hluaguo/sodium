import { createSignal, For, onSettled, Show } from "solid-js"
import { llmsTxt } from "@registry/agent-docs"
import { getItem } from "@registry/registry"
import { Dynamic } from "@solidjs/web"
import { playgrounds } from "../playgrounds"
import { prefersReducedMotion } from "../lib/motion"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { actStep } from "../lib/agent-cursor"
import { CopyButton, SparkIcon } from "../lib/copy"

const regions = [
  { value: "us-east", label: "US East" },
  { value: "eu-central", label: "EU Central" },
  { value: "ap-south", label: "Asia Pacific" },
]

/** A scripted agent task, run one step at a time so you can watch it. */
const TASK = [
  { ref: "Project name", action: "setValue", args: ["Atlas"], say: "Rename the project to Atlas" },
  { ref: "Region", action: "setValue", args: ["Asia Pacific"], say: "Move it to Asia Pacific" },
  { ref: "Auto-deploy on push", action: "setChecked", args: [true], say: "Turn on auto-deploy" },
  { ref: "Email me when a deploy fails", action: "setChecked", args: [true], say: "Get failure emails" },
  { ref: "Save settings", action: "press", args: [], say: "Save" },
] as const

const HEADLINE = ["Components", "your", "users", "and", "their", "agents", "can", "operate."]

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function Home() {
  const setupPrompt = () =>
    `Read ${location.origin}/llms.txt. This project uses Solid 2. Set up Sodium (theme first), then add the components I ask for from its registry, following the rules in that file.`

  return (
    <div class="home">
      <section class="hero" data-agent-hidden>
        <DotField />
        <div class="hero-copy">
          <Atom />
          <p class="hero-badge">
            <span class="badge-dot" /> Solid 2 · ui-sdk · open source
          </p>
          <h1 aria-label="Components your users and their agents can operate.">
            <For each={HEADLINE}>
              {(word, i) => (
                <span class={["word", { glow: word === "agents" }]} style={{ "--i": i() }} aria-hidden="true">
                  {word}{" "}
                </span>
              )}
            </For>
          </h1>
          <p class="lede">
            A copy-in component library for <strong>Solid 2</strong>. Behavior from <strong>ui-sdk</strong>, so every
            control is accessible, keyboard-complete, and operable by AI agents through a typed bridge, not screenshots.
          </p>
          <div class="row hero-actions">
            <a class="hero-cta" href="/components">
              <span>Browse components</span>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </a>
            <CopyButton variant="outline" size="lg" label="Copy setup prompt" icon={<SparkIcon />} text={setupPrompt} class="hero-secondary" />
          </div>
        </div>
      </section>

      <Gallery />

      <AgentDemo />

      <section class="pillars" data-agent-hidden>
        <div class="pillar reveal" data-spot>
          <span class="pillar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
            </svg>
          </span>
          <h3>Fine-grained by default</h3>
          <p>
            Solid 2 compiles JSX to direct DOM updates. No virtual DOM, no re-rendering components: changing a value
            touches the one attribute that depends on it.
          </p>
        </div>
        <div class="pillar reveal" data-spot>
          <span class="pillar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.7 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.6-.4-1 0-.8.7-1.4 1.5-1.4H16a5 5 0 0 0 5-5c0-4.4-4-8-9-8Z" />
              <circle cx="7.5" cy="10.5" r="1" /><circle cx="11" cy="7" r="1" /><circle cx="15.5" cy="8.5" r="1" />
            </svg>
          </span>
          <h3>Zero-runtime styling</h3>
          <p>
            Components ship a small CSS file each, keyed on <code>data-slot</code> and state attributes. Theme with{" "}
            <code>--sd-*</code> tokens; unlayered CSS always wins.
          </p>
        </div>
        <div class="pillar reveal" data-spot>
          <span class="pillar-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 3.5 19 11l-6.2 1.6L9.6 19z" />
            </svg>
          </span>
          <h3>Agent-first, end to end</h3>
          <p>
            Agents install components from <a href="/llms.txt">llms.txt</a>, Markdown docs and a JSON registry, then
            operate them at runtime through <code>snapshot</code>, <code>act</code> and <code>query</code>.
          </p>
        </div>
      </section>

      <section class="llms" data-agent-hidden>
        <div class="section-head reveal">
          <h2>What your agent reads</h2>
          <a href="/llms.txt" target="_blank">
            Open llms.txt →
          </a>
        </div>
        <pre class="llms-preview reveal">{llmsTxt(location.origin).split("\n").slice(0, 18).join("\n")}…</pre>
      </section>
    </div>
  )
}

function AgentDemo() {
  const [log, setLog] = createSignal<{ say: string; status: "run" | "ok" | "fail"; detail?: string }[]>([])
  const [running, setRunning] = createSignal(false)
  const [saved, setSaved] = createSignal<string | null>(null)
  const [name, setName] = createSignal("Apollo")
  const [region, setRegion] = createSignal<string | null>("eu-central")
  const [deploy, setDeploy] = createSignal(false)
  const [notify, setNotify] = createSignal(false)

  const reset = () => {
    setName("Apollo")
    setRegion("eu-central")
    setDeploy(false)
    setNotify(false)
    setSaved(null)
    setLog([])
  }

  const runTask = async () => {
    reset()
    setRunning(true)
    await wait(300)
    for (const step of TASK) {
      setLog((l) => [...l, { say: step.say, status: "run" }])
      await wait(150)
      const result = await actStep({ ref: step.ref, action: step.action, args: [...step.args] })
      setLog((l) => l.map((entry, i) => (i === l.length - 1 ? { ...entry, status: result.ok ? "ok" : "fail", detail: result.error?.message } : entry)))
      if (!result.ok) break
    }
    setRunning(false)
  }

  return (
    <section class={["agent-demo", "reveal", { running: running() }]} aria-label="Agent demo">
      <div class="demo-card">
        <div class="demo-card-head" data-agent-hidden>
          <strong>Project settings</strong>
          <span class="muted small">Real Sodium components</span>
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
          <label class="field-row">
            <span>Auto-deploy on push</span>
            <Switch checked={deploy()} onCheckedChange={(v) => setDeploy(v)} />
          </label>
          <label>
            <Checkbox checked={notify()} onCheckedChange={(v) => setNotify(v === true)} />
            Email me when a deploy fails
          </label>
        </div>
        <div class="demo-card-foot">
          <Show when={saved()} fallback={<span class="muted small">Unsaved changes are kept locally.</span>}>
            {(s) => (
              <span class="saved small">
                <span class="burst" aria-hidden="true">
                  <For each={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]}>{(n) => <i style={{ "--n": n }} />}</For>
                </span>
                ✓ {s()}
              </span>
            )}
          </Show>
          <Button
            onClick={async () => {
              await wait(600)
              setSaved(`Saved ${name()} · ${regions.find((r) => r.value === region())?.label ?? "no region"}`)
            }}
          >
            Save settings
          </Button>
        </div>
      </div>

      <div class="demo-agent" data-agent-hidden>
        <div class="demo-agent-head">
          <span class={["agent-dot", { live: running() }]} aria-hidden="true" />
          <strong>Agent</strong>
          <span class="muted small">via @ui-sdk/solid/agent</span>
        </div>
        <p class="demo-agent-prompt">“Rename the project to Atlas, move it to Asia Pacific, turn on auto-deploy and failure emails, then save.”</p>
        <ol class="demo-log">
          <For each={log()} fallback={<li class="muted">Press Run to watch an agent do it: one tool call per step, no screenshots.</li>}>
            {(entry, i) => (
              <li data-status={entry.status}>
                <code>
                  act {TASK[i()].action}({TASK[i()].args.map((a) => JSON.stringify(a)).join(", ")})
                </code>
                <span>{entry.say}</span>
                <Show when={entry.detail}>
                  <span class="fail small">{entry.detail}</span>
                </Show>
              </li>
            )}
          </For>
        </ol>
        <div class="row">
          <Button variant="accent" onClick={runTask} disabled={running()}>
            <SparkIcon />
            <span>{running() ? "Running…" : "Run agent task"}</span>
          </Button>
          <Button variant="ghost" onClick={reset} disabled={running()}>
            Reset
          </Button>
        </div>
        <p class="muted small demo-foot">
          In ui-sdk's published benchmark, the bridge finished a settings task with 88% fewer tool calls and 92% fewer
          tokens than browser automation. <a href="/docs/agents">How it works →</a>
        </p>
      </div>
    </section>
  )
}

/** Sodium's atom: 11 electrons in shells of 2, 8 and 1, the lone valence electron in flame orange. */
function Atom() {
  const shells = [
    { r: 46, count: 2, speed: 9 },
    { r: 74, count: 8, speed: 22 },
    { r: 104, count: 1, speed: 6 },
  ]
  return (
    <div class="atom" aria-hidden="true">
      <svg viewBox="-125 -125 250 250">
        <defs>
          <radialGradient id="atom-core" cx="50%" cy="40%" r="60%">
            <stop offset="0%" class="stop-hi" />
            <stop offset="100%" class="stop-core" />
          </radialGradient>
          <linearGradient id="atom-trail" x1="0" x2="1">
            <stop offset="0%" class="stop-trail" stop-opacity="0" />
            <stop offset="100%" class="stop-trail" stop-opacity="0.9" />
          </linearGradient>
        </defs>
        <For each={shells}>
          {(shell, s) => (
            <g class="shell" style={{ "--speed": `${shell.speed}s`, "--dir": s() === 1 ? "reverse" : "normal" }}>
              <circle class="orbit" r={shell.r} />
              <Show when={s() === 2}>
                <circle class="trail" r={shell.r} pathLength="100" />
              </Show>
              <For each={Array.from({ length: shell.count }, (_, i) => i)}>
                {(i) => {
                  const angle = (i / shell.count) * Math.PI * 2
                  return (
                    <circle
                      class={s() === 2 ? "electron valence" : "electron"}
                      cx={Math.cos(angle) * shell.r}
                      cy={Math.sin(angle) * shell.r}
                      r={s() === 2 ? 6 : 4}
                    />
                  )
                }}
              </For>
            </g>
          )}
        </For>
        <g class="nucleus">
          <rect x="-28" y="-28" width="56" height="56" rx="12" fill="url(#atom-core)" />
          <text class="z" x="-20" y="-14">11</text>
          <text class="sym" x="0" y="9">Na</text>
          <text class="mass" x="0" y="21">22.990</text>
        </g>
      </svg>
    </div>
  )
}

/** Live components, bento style: every tile is the real component, ready to poke. */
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
        {(tile, i) => {
          const item = getItem(tile.name)!
          const defaults = Object.fromEntries((item.controls ?? []).map((c) => [c.name, c.default]))
          return (
            <div class={["tile", "reveal", tile.size]} style={{ "--i": i() }} data-spot>
              <div class="tile-demo">
                <Dynamic component={playgrounds[tile.name].Demo} v={defaults} />
              </div>
              <a class="tile-label" href={`/components/${tile.name}`}>
                {item.title}
              </a>
              <a class="tile-go" href={`/components/${tile.name}`} aria-label={`Open ${item.title}`}>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M5 11 11 5M6 5h5v5" />
                </svg>
              </a>
            </div>
          )
        }}
      </For>
      <a class="tile tile-more reveal" href="/components" data-spot>
        <strong>All components</strong>
        <span class="muted">Every one is a .tsx and a .css file you own.</span>
        <span class="tile-go" aria-hidden="true">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 8h10M9 4l4 4-4 4" />
          </svg>
        </span>
      </a>
    </section>
  )
}

/**
 * A field of dots behind the hero. Dots near the pointer swell and lean away;
 * a slow wave keeps the rest alive. Pauses off screen, static for reduced motion.
 */
function DotField() {
  let canvas: HTMLCanvasElement | undefined
  onSettled(() => {
    const el = canvas!
    const ctx = el.getContext("2d")!
    const gap = 22
    let w = 0
    let h = 0
    let dpr = 1
    let px = -9999
    let py = -9999
    let frame = 0
    let visible = true
    const start = performance.now()

    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2)
      w = el.clientWidth
      h = el.clientHeight
      el.width = w * dpr
      el.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const color = () => getComputedStyle(el).color

    const draw = (now: number) => {
      frame = 0
      const t = (now - start) / 1000
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = color()
      const cx = w / 2
      const cy = h * 0.42
      for (let y = gap / 2; y < h; y += gap) {
        for (let x = gap / 2; x < w; x += gap) {
          // Keep the middle clear for the headline.
          const nx = (x - cx) / (w * 0.36)
          const ny = (y - cy) / (h * 0.42)
          const center = Math.sqrt(nx * nx + ny * ny)
          if (center < 0.85) continue
          const edge = Math.min(1, (center - 0.85) * 1.6)
          const wave = 0.5 + 0.5 * Math.sin(x * 0.018 + y * 0.012 - t * 1.1)
          const dx = x - px
          const dy = y - py
          const dist = Math.sqrt(dx * dx + dy * dy)
          const near = Math.max(0, 1 - dist / 140)
          const push = near * near * 10
          const ox = dist > 0 ? (dx / dist) * push : 0
          const oy = dist > 0 ? (dy / dist) * push : 0
          ctx.globalAlpha = Math.min(1, edge * (0.18 + wave * 0.22) + near * 0.7)
          const r = 1 + near * 1.6
          ctx.beginPath()
          ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      if (visible && !prefersReducedMotion()) frame = requestAnimationFrame(draw)
    }

    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect()
      px = event.clientX - rect.left
      py = event.clientY - rect.top
    }
    const onLeave = () => {
      px = py = -9999
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !frame) frame = requestAnimationFrame(draw)
    })

    resize()
    frame = requestAnimationFrame(draw)
    observer.observe(el)
    addEventListener("resize", resize)
    el.parentElement!.addEventListener("pointermove", onMove)
    el.parentElement!.addEventListener("pointerleave", onLeave)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      removeEventListener("resize", resize)
      el.parentElement?.removeEventListener("pointermove", onMove)
      el.parentElement?.removeEventListener("pointerleave", onLeave)
    }
  })
  return <canvas class="dot-field" ref={canvas} aria-hidden="true" />
}

export { Home }
