import { createEffect, createSignal, onSettled } from "solid-js"
import { agent } from "../agent"
import { Switch } from "@/components/ui/switch"
import { FrameworkSwitch, framework } from "../lib/framework"
import { ArrowIcon } from "../lib/icons"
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

function McpUsage() {
  return (
    <div class="feature-mcp-usage" data-agent-hidden>
      <p>Let your agent truly understand motion.</p>
      <ul class="feature-mcp-prompts" aria-label="Example requests">
        <li>“Why does the dialog jump when it opens?”</li>
        <li>“Make the drawer feel like it has weight.”</li>
      </ul>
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
          <Card title="Sodium MCP" href="/docs/mcp" visual={McpUsage} />
        </div>
      </div>
    </section>
  )
}
