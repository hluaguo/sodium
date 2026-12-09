import { createEffect, createSignal, For, onSettled } from "solid-js"
import { agent } from "../agent"
import { Switch } from "@/components/ui/switch"
import { FrameworkSwitch, framework } from "../lib/framework"
import { ArrowIcon } from "../lib/icons"
import { useVisibleMotion } from "../lib/home-feel"
import "./home-features.css"

function FrameworkVisual() {
  let root: HTMLDivElement | undefined
  const positions = new Map<HTMLElement, DOMRect>()
  createEffect(framework, () => {
    if (!root) return
    const tokens = [...root.querySelectorAll<HTMLElement>("[data-shared-token]")]
    const previous = new Map(
      tokens.map((token) => {
        const rect = positions.get(token)
        const transform = getComputedStyle(token).transform
        return [token, rect ? rect.left + (transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m41) : undefined]
      }),
    )
    const frame = requestAnimationFrame(() => {
      for (const token of tokens) {
        const from = previous.get(token)
        for (const animation of token.getAnimations()) animation.cancel()
        const to = token.getBoundingClientRect()
        positions.set(token, to)
        if (from === undefined || matchMedia("(prefers-reduced-motion: reduce)").matches) continue
        const x = from - to.left
        if (Math.abs(x) < 1) continue
        const duration = Number.parseFloat(getComputedStyle(token).getPropertyValue("--sd-duration-slow")) || 300
        token.animate([{ transform: `translateX(${x}px)` }, { transform: "none" }], {
          duration,
          easing: "cubic-bezier(.32,.72,0,1)",
        })
      }
    })
    return () => cancelAnimationFrame(frame)
  })
  return (
    <div class="feature-code-visual" ref={root} data-agent-hidden>
      <FrameworkSwitch />
      <div class="feature-code" aria-label={framework() === "react" ? "React switch example" : "Solid switch example"}>
        <code>
          <span class="feature-token">const</span> [on, setOn] =
        </code>
        <code class="feature-code-indent">
          <span class="feature-token">{framework() === "react" ? "useState" : "createSignal"}</span>
          <span data-shared-token>(false)</span>
        </code>
        <code>&lt;Switch</code>
        <code class="feature-code-indent">
          checked=&#123;<span>on{framework() === "solid" ? "()" : ""}</span>
          <span data-shared-token>&#125;</span>
        </code>
        <code class="feature-code-indent">onCheckedChange=&#123;setOn&#125;</code>
        <code>/&gt;</code>
      </div>
    </div>
  )
}

function SnapshotVisual() {
  let row: HTMLElement | undefined
  const [enabled, setEnabled] = createSignal(false)
  const [entry, setEntry] = createSignal<{ label?: string; checked?: boolean; component?: string }>()
  createEffect(enabled, () => {
    const frame = requestAnimationFrame(() => {
      setEntry(agent.snapshot().find((item) => item.label === "Auto sync"))
      row?.animate([{ opacity: 0.45 }, { opacity: 1 }], { duration: 150 })
    })
    return () => cancelAnimationFrame(frame)
  })
  onSettled(() => {
    setEntry(agent.snapshot().find((item) => item.label === "Auto sync"))
  })
  return (
    <div class="feature-snapshot-visual">
      <label class="feature-live-control">
        <span>Auto sync</span>
        <Switch
          aria-label="Auto sync"
          checked={enabled()}
          onCheckedChange={(next) => {
            setEnabled(next)
            setEntry((previous) => ({ ...previous, checked: next }))
          }}
        />
      </label>
      <div class="feature-json" data-agent-hidden>
        <span class="feature-code-caption">snapshot()</span>
        <code>{"{"}</code>
        <code class="feature-code-indent">
          <span>"component"</span>: "{entry()?.component ?? "switch"}",
        </code>
        <code class="feature-code-indent">
          <span>"label"</span>: "{entry()?.label ?? "Auto sync"}",
        </code>
        <code class="feature-code-indent feature-json-highlight" ref={row}>
          <span>"checked"</span>:{" "}
          <span class="feature-json-value">{JSON.stringify(entry()?.checked ?? enabled())}</span>
        </code>
        <code>{"}"}</code>
      </div>
    </div>
  )
}

// Sample Sodium's actual --sd-spring linear() timing curve at equal time intervals.
const SPRING_STOPS = [
  [0, 0],
  [0.02, 0.028],
  [0.04, 0.105],
  [0.08, 0.23],
  [0.15, 0.47],
  [0.23, 0.71],
  [0.32, 0.87],
  [0.42, 0.965],
  [0.52, 1.006],
  [0.6, 1.012],
  [0.7, 1.008],
  [0.82, 1.003],
  [1, 1],
]
function sampleSpring(progress: number) {
  for (let i = 1; i < SPRING_STOPS.length; i++) {
    const [endTime, endValue] = SPRING_STOPS[i]!
    if (progress > endTime) continue
    const [startTime, startValue] = SPRING_STOPS[i - 1]!
    return startValue + ((endValue - startValue) * (progress - startTime)) / (endTime - startTime)
  }
  return 1
}
const FRAMES = Array.from({ length: 6 }, (_, i) => sampleSpring(i / 5))
function FilmstripVisual() {
  let root: HTMLDivElement | undefined
  let timer: ReturnType<typeof setInterval> | undefined
  let manual = false
  const [active, setActive] = createSignal(0)
  const [duration, setDuration] = createSignal(220)
  const elapsed = (index: number) => Math.round((duration() * index) / (FRAMES.length - 1))
  onSettled(() => {
    const mobile = matchMedia("(max-width: 640px), (pointer: coarse)")
    const sync = () => setDuration(mobile.matches ? 320 : 220)
    sync()
    mobile.addEventListener("change", sync)
    return () => mobile.removeEventListener("change", sync)
  })
  const pause = () => {
    clearInterval(timer)
    manual = true
  }
  let strip: HTMLDivElement | undefined
  const scrub = (event: PointerEvent) => {
    if (!strip) return
    const rect = strip.getBoundingClientRect()
    setActive(
      Math.max(0, Math.min(FRAMES.length - 1, Math.floor(((event.clientX - rect.left) / rect.width) * FRAMES.length))),
    )
  }
  useVisibleMotion(
    () => root,
    (visible) => {
      clearInterval(timer)
      if (visible && !manual) timer = setInterval(() => setActive((n) => (n + 1) % FRAMES.length), 400)
    },
  )
  return (
    <div class="feature-film" ref={root} data-agent-hidden>
      <div class="feature-film-preview" aria-hidden="true">
        <div class="feature-film-large-track">
          <span style={{ transform: `translateX(${FRAMES[active()] * 96}px)` }} />
        </div>
      </div>
      <div
        class="feature-filmstrip"
        ref={strip}
        role="group"
        aria-label="Scrub switch animation"
        onPointerEnter={pause}
        onFocusIn={pause}
        onPointerDown={(event) => {
          pause()
          event.currentTarget.setPointerCapture(event.pointerId)
          scrub(event)
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) scrub(event)
        }}
        onPointerUp={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) scrub(event)
        }}
        onKeyDown={(event) => {
          if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return
          event.preventDefault()
          pause()
          setActive((n) =>
            event.key === "Home"
              ? 0
              : event.key === "End"
                ? FRAMES.length - 1
                : Math.max(0, Math.min(FRAMES.length - 1, n + (event.key === "ArrowRight" ? 1 : -1))),
          )
          event.currentTarget.querySelectorAll<HTMLButtonElement>("button")[active()]?.focus()
        }}
      >
        <For each={FRAMES}>
          {(progress, i) => (
            <button
              type="button"
              aria-label={`Frame at ${elapsed(i())} milliseconds`}
              aria-pressed={active() === i() ? "true" : "false"}
              onClick={(event) => {
                if (event.detail === 0) {
                  pause()
                  setActive(i())
                }
              }}
            >
              <span class="feature-film-track">
                <i style={{ "--film-progress": progress }} />
              </span>
              <span>{elapsed(i())}</span>
            </button>
          )}
        </For>
      </div>
      <span class="feature-film-time">
        {elapsed(active())} / {duration()} ms
      </span>
    </div>
  )
}

function Card(props: { title: string; href: string; visual: () => import("@solidjs/web").JSX.Element }) {
  return (
    <article class="home-feature-card" data-home-reveal>
      <div class="feature-copy" data-agent-hidden>
        <h3>
          <a href={props.href}>
            {props.title} <ArrowIcon />
          </a>
        </h3>
      </div>
      <div class="feature-visual">
        <props.visual />
      </div>
    </article>
  )
}

export function HomeFeatures() {
  return (
    <section class="home-band home-features" aria-labelledby="home-features-title">
      <div class="home-band-inner">
        <header class="home-editorial-head" data-agent-hidden>
          <h2 id="home-features-title">Frameworks and tools</h2>
        </header>
        <div class="home-feature-grid" role="region" aria-label="Framework and tool previews" tabindex={0}>
          <Card title="React and Solid" href="/docs" visual={FrameworkVisual} />
          <Card title="Agent bridge" href="/docs/agents" visual={SnapshotVisual} />
          <Card title="Motion inspection" href="/sodium-mcp.md" visual={FilmstripVisual} />
        </div>
      </div>
    </section>
  )
}
