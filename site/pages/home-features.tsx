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

// Real Chromium captures from tests/fixtures/home-mcp-demo.html, sampled with
// sodium_capture in each color scheme. The fixed capture has one unchanged
// frame; repeat it across the comparison to show its stationary hit target.
const FILM_FRAMES = [0, 95, 295] as const
const FINDING_FRAME = FILM_FRAMES.length - 1

function FilmstripVisual() {
  let root: HTMLDivElement | undefined
  let timer: ReturnType<typeof setInterval> | undefined
  let running = false
  let hovered = false
  let focused = false
  let dragging = false
  const [active, setActive] = createSignal(FINDING_FRAME)
  const sync = () => {
    clearInterval(timer)
    if (running && !hovered && !focused && !dragging) {
      timer = setInterval(() => setActive((n) => (n + 1) % FILM_FRAMES.length), 900)
    }
  }
  useVisibleMotion(
    () => root,
    (visible) => {
      running = visible
      if (!visible && matchMedia("(prefers-reduced-motion: reduce)").matches) setActive(FINDING_FRAME)
      sync()
    },
  )
  onSettled(() => {
    const card = root?.closest("article")
    if (!card) return
    const enter = () => {
      hovered = true
      sync()
    }
    const leave = () => {
      hovered = false
      sync()
    }
    const focusIn = () => {
      focused = true
      sync()
    }
    const focusOut = (event: FocusEvent) => {
      focused = card.contains(event.relatedTarget as Node | null)
      sync()
    }
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    const reduce = () => {
      if (motion.matches) setActive(FINDING_FRAME)
    }
    motion.addEventListener("change", reduce)
    card.addEventListener("pointerenter", enter)
    card.addEventListener("pointerleave", leave)
    card.addEventListener("focusin", focusIn)
    card.addEventListener("focusout", focusOut)
    return () => {
      clearInterval(timer)
      motion.removeEventListener("change", reduce)
      card.removeEventListener("pointerenter", enter)
      card.removeEventListener("pointerleave", leave)
      card.removeEventListener("focusin", focusIn)
      card.removeEventListener("focusout", focusOut)
    }
  })
  const scrub = (event: PointerEvent) => {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    setActive(
      Math.max(0, Math.min(FINDING_FRAME, Math.floor(((event.clientX - rect.left) / rect.width) * FILM_FRAMES.length))),
    )
  }
  const stopDrag = () => {
    dragging = false
    sync()
  }
  const Strip = (props: { result: "before" | "after" }) => (
    <div
      class="feature-filmstrip"
      role="group"
      aria-label={props.result === "before" ? "Scrub original capture" : "Scrub fixed capture"}
      onPointerDown={(event) => {
        dragging = true
        sync()
        event.currentTarget.setPointerCapture(event.pointerId)
        scrub(event)
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) scrub(event)
      }}
      onPointerUp={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) scrub(event)
        stopDrag()
      }}
      onPointerCancel={stopDrag}
      onLostPointerCapture={stopDrag}
      onKeyDown={(event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return
        event.preventDefault()
        setActive((n) =>
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? FINDING_FRAME
              : Math.max(0, Math.min(FINDING_FRAME, n + (event.key === "ArrowRight" ? 1 : -1))),
        )
        event.currentTarget.querySelectorAll<HTMLButtonElement>("button")[active()]?.focus()
      }}
    >
      <For each={FILM_FRAMES}>
        {(elapsed, i) => {
          const name = () => (props.result === "before" ? `before-${i()}` : "after")
          const finding = () => props.result === "before" && i() === FINDING_FRAME
          return (
            <button
              type="button"
              aria-label={`${props.result}, frame at approximately ${elapsed} milliseconds${finding() ? ", hit target moved 24 pixels" : ""}`}
              aria-pressed={active() === i() ? "true" : "false"}
              data-finding={finding() ? "hover-moved-hit-target" : undefined}
              onClick={() => setActive(i())}
            >
              <span class="feature-film-frame">
                <img
                  class="feature-frame-light"
                  src={`/home/mcp/light-${name()}.webp`}
                  alt=""
                  width={128}
                  height={64}
                />
                <img class="feature-frame-dark" src={`/home/mcp/dark-${name()}.webp`} alt="" width={128} height={64} />
                {/* The crop is 128×64; the captured resting hit box is (8, 16, 88, 32). */}
                <svg class="feature-film-annotation" viewBox="0 0 128 64" aria-hidden="true">
                  <rect class="feature-film-hitbox" x="8" y="16" width="88" height="32" rx="8" />
                  {finding() && (
                    <g class="feature-film-dimension">
                      <path d="M8 49v11 M32 49v11 M8 56h24" />
                      <text x="37" y="60">
                        24px
                      </text>
                    </g>
                  )}
                </svg>
              </span>
              <span>{elapsed} ms</span>
            </button>
          )
        }}
      </For>
    </div>
  )
  return (
    <div class="feature-film" ref={root} data-agent-hidden>
      <code class="feature-mcp-call">
        sodium_capture({"{"}
        <br />
        {"  "}
        <span>action:</span> {'{ kind: "hover",'}
        <br />
        {"    "}
        <span>target:</span> {'"#save" },'}
        <br />
        {"  "}
        <span>save_as:</span> "before"
        <br />
        {"}"})
      </code>
      <Strip result="before" />
      <p class="feature-film-finding">
        <span aria-hidden="true" /> Hover moved the hit target · 24 px
      </p>
      <p class="feature-film-fix">Remove hover translation. Capture again as “after”.</p>
      <code class="feature-mcp-call">
        sodium_compare({"{"}
        <br />
        {"  "}
        <span>baseline:</span> "before",
        <br />
        {"  "}
        <span>candidate:</span> "after"
        <br />
        {"}"})
      </code>
      <Strip result="after" />
      <p class="feature-film-result" data-compared-result>
        ✓ Hit target stays put · 0 px travel
      </p>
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
          <Card title="Sodium MCP" href="/docs/mcp" visual={FilmstripVisual} />
        </div>
      </div>
    </section>
  )
}
