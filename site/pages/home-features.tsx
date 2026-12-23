import { createEffect, createSignal, For, onSettled } from "solid-js"
import { agent } from "../agent"
import { Switch } from "@/components/ui/switch"
import { FrameworkSwitch, framework } from "../lib/framework"
import { ArrowIcon, ArrowRightIcon } from "../lib/icons"
import { joinJourney } from "../lib/journey"
import { homeMotionDuration } from "../lib/home-feel"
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

type MotionFrame = { ms: number; position: number }

function McpUsage() {
  let track!: HTMLDivElement
  let marker!: HTMLSpanElement
  let animation: Animation | undefined
  let raf = 0
  let target = 0
  const [frames, setFrames] = createSignal<MotionFrame[]>([{ ms: 0, position: 0 }])
  const [selected, setSelected] = createSignal(0)
  const [recording, setRecording] = createSignal(false)
  const travel = () => Math.max(1, track.clientWidth - marker.offsetWidth - 8)
  const position = () => {
    const transform = getComputedStyle(marker).transform
    return transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m41
  }
  const showFrame = (index: number) => {
    if (recording()) return
    setSelected(index)
    marker.style.transform = `translateX(${frames()[index].position * travel()}px)`
  }
  const run = () => {
    cancelAnimationFrame(raf)
    const from = position()
    animation?.cancel()
    target = recording() ? (target ? 0 : 1) : from >= travel() / 2 ? 0 : 1
    const end = target * travel()
    const duration = homeMotionDuration(marker, true)
    const easing = getComputedStyle(marker).getPropertyValue("--sd-ease").trim()
    setRecording(true)
    setSelected(0)
    setFrames([{ ms: 0, position: from / travel() }])
    marker.style.transform = `translateX(${end}px)`
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
    animation = marker.animate(
      reduced
        ? [{ opacity: 0.55 }, { opacity: 1 }]
        : [{ transform: `translateX(${from}px)` }, { transform: `translateX(${end}px)` }],
      { duration, easing },
    )
    const sample = () => {
      const ms = Math.min(duration, Number(animation?.currentTime ?? 0))
      const count = frames().length
      if (ms >= (count * duration) / 3 || ms === duration) {
        setFrames((previous) => [...previous, { ms: Math.round(ms), position: position() / travel() }])
        setSelected(count)
      }
      if (ms < duration) raf = requestAnimationFrame(sample)
      else setRecording(false)
    }
    raf = requestAnimationFrame(sample)
  }
  onSettled(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.at(-1)!.isIntersecting) return
        observer.disconnect()
        run()
      },
      { threshold: 0.5 },
    )
    observer.observe(track)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
      animation?.cancel()
    }
  })
  return (
    <div class="feature-mcp-usage">
      <div class="feature-motion-track" ref={track} aria-hidden="true">
        <span class="feature-motion-marker" ref={marker} />
      </div>
      <div class="feature-motion-controls">
        <button type="button" class="feature-motion-run" onClick={run}>
          {recording() ? "Replay motion" : "Run motion"} <ArrowRightIcon />
        </button>
        <span class="feature-motion-time" aria-live="off">
          <span>{frames()[selected()]?.ms ?? 0}</span>ms
        </span>
      </div>
      <div class="feature-motion-frames" role="group" aria-label="Captured frames">
        <For each={frames()}>
          {(frame, index) => (
            <button
              type="button"
              aria-label={`View captured frame at ${frame.ms} milliseconds`}
              aria-pressed={selected() === index() ? "true" : "false"}
              disabled={recording()}
              onClick={() => showFrame(index())}
            >
              <span class="feature-motion-thumbnail" aria-hidden="true">
                <i style={{ "--frame-position": frame.position }} />
              </span>
              {frame.ms}ms
            </button>
          )}
        </For>
      </div>
    </div>
  )
}

function Card(props: {
  title: string
  href: string
  visual: () => import("@solidjs/web").JSX.Element
  active: boolean
}) {
  return (
    <article class="home-feature-card" data-active={props.active ? "" : undefined}>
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

const FEATURES = [
  { title: "React and Solid", href: "/docs", visual: FrameworkVisual },
  { title: "Agent bridge", href: "/docs/agents", visual: SnapshotVisual },
  { title: "Sodium MCP", href: "/docs/mcp", visual: McpUsage },
]

export function HomeFeatures() {
  let root!: HTMLElement
  const [active, setActive] = createSignal(0)
  onSettled(() => {
    const journey = joinJourney(root, {
      plumb: "both",
      locate() {
        const live = root.querySelector('.feature-live-control [role="switch"]')?.getBoundingClientRect()
        if (live?.width) return { x: live.left - 16, y: live.top + live.height / 2, width: 12 }
        const tab = root.querySelector('.home-feature-tabs [aria-pressed="true"]')?.getBoundingClientRect()
        return tab && { x: tab.left + 12, y: tab.top + tab.height / 2, width: 8 }
      },
    })
    const nudge = () => journey.nudge()
    root.addEventListener("click", nudge)
    return () => {
      root.removeEventListener("click", nudge)
      journey.leave()
    }
  })
  return (
    <section class="home-band home-features" ref={root} aria-labelledby="home-features-title">
      <div class="home-band-inner">
        <header class="home-heading" data-agent-hidden>
          <h2 id="home-features-title">Frameworks and tools</h2>
          <div class="home-feature-links">
            <a class="home-link" href="/frames/">
              Frames <ArrowRightIcon />
            </a>
            <a class="home-link" href="/playground">
              Playground <ArrowRightIcon />
            </a>
            <a class="home-link" href="/recipes">
              Recipes <ArrowRightIcon />
            </a>
          </div>
        </header>
        <div class="home-feature-tabs" role="group" aria-label="Select a tool preview" data-agent-hidden>
          <For each={FEATURES}>
            {(item, index) => (
              <button
                type="button"
                aria-pressed={active() === index() ? "true" : "false"}
                onClick={() => setActive(index())}
              >
                {item.title}
              </button>
            )}
          </For>
        </div>
        <div class="home-feature-grid" data-home-reveal role="region" aria-label="Framework and tool previews">
          <For each={FEATURES}>
            {(item, index) => (
              <Card title={item.title} href={item.href} visual={item.visual} active={active() === index()} />
            )}
          </For>
        </div>
      </div>
    </section>
  )
}
