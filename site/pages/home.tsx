import { createSignal, For, onSettled, Show } from "solid-js"
import { components, freeBlocks, getItem } from "@registry/registry"
import { Dynamic } from "@solidjs/web"
import { playgrounds } from "../playgrounds"
import { AnimatedNumber } from "@/components/ui/animated-number"
import { parseSteps, runSteps } from "../lib/agent-run"
import { CheckIcon, SparkIcon } from "../lib/copy"
import { framework } from "../lib/framework"
import { ArrowRightIcon, PlayIcon, StopIcon } from "../lib/icons"
import { prefersReducedMotion } from "../lib/motion"
import { sleep, StageCursor, tokenMs } from "../lib/stage-cursor"
import { introWanted, Vault } from "./home-vault"
import { HomeWindow } from "./home-window"
import "./home.css"

/** The setup prompt a person hands to their coding agent. */
function setupPrompt() {
  const fw = framework()
  return `Read ${location.origin}/llms.txt. This project uses ${fw === "react" ? "React 19" : "Solid 2"}. Set up Sodium (theme first), then add the components you need from its ${fw} registry, following the rules in that file.`
}

/** Copies the agent setup prompt, and confirms in place without shifting layout. */
function PromptButton() {
  const [copied, setCopied] = createSignal(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  return (
    <button
      type="button"
      class={["home-pill", { copied: copied() }]}
      onClick={async () => {
        await navigator.clipboard.writeText(setupPrompt())
        setCopied(true)
        clearTimeout(timer)
        timer = setTimeout(() => setCopied(false), 1800)
      }}
    >
      <span class="home-pill-icon" aria-hidden="true">
        <Show when={copied()} fallback={<SparkIcon />}>
          <CheckIcon />
        </Show>
      </span>
      <span class="home-pill-labels">
        <span>Copy agent prompt</span>
        <span aria-live="polite">{copied() ? "Prompt copied" : ""}</span>
      </span>
    </button>
  )
}

function Home() {
  const [intro, setIntro] = createSignal(introWanted())
  return (
    <div class="home">
      <Show when={intro()}>
        <Vault onDone={() => setIntro(false)} />
      </Show>
      <section class="home-hero" aria-labelledby="home-title">
        <div class="home-hero-copy" data-agent-hidden>
          <h1 id="home-title" class="home-title">
            <span class="home-line" style={{ "--i": 0 }}>
              <span>Built for people.</span>
            </span>
            <span class="home-line" style={{ "--i": 1 }}>
              <span>Operable by agents.</span>
            </span>
          </h1>
          <p class="home-lede">
            Copy-in components and blocks for React 19 and Solid 2 on ui-sdk. Keyboard{"\u2011"}complete, zero-runtime CSS,
            and every control speaks a typed agent bridge.
          </p>
          <div class="home-actions">
            <a class="home-cta" href="/components">
              <span>Explore components</span>
              <ArrowRightIcon />
            </a>
            <PromptButton />
          </div>
        </div>
        <div class="home-window-wrap">
          <HomeWindow />
        </div>
      </section>

      <GallerySection />

      <Stats />

      <section class="home-cta-section" aria-labelledby="cta-title" data-agent-hidden>
        <h2 id="cta-title">Own the source.</h2>
        <p class="home-lede">
          Start with the theme, copy only what you need, or let your coding agent pull straight from the registry.
        </p>
        <div class="home-actions">
          <a class="home-cta" href="/docs">
            <span>Read setup guide</span>
            <ArrowRightIcon />
          </a>
          <a class="home-pill" href="/blocks">
            <span>Explore {freeBlocks.length} blocks</span>
            <ArrowRightIcon />
          </a>
          <a class="home-link" href="/docs/agents">
            <span>How agents work</span>
            <ArrowRightIcon />
          </a>
        </div>
      </section>
    </div>
  )
}

/** Three numbers that count up the first time they scroll into view. */
function Stats() {
  const [seen, setSeen] = createSignal(false)
  let el!: HTMLElement
  onSettled(() => {
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true)
          io.disconnect()
        }
      },
      { threshold: 0.4 },
    )
    io.observe(el)
    return () => io.disconnect()
  })
  const stats = () => [
    { value: components.length, label: "MIT components and blocks you own", href: "/components", link: "Browse catalog" },
    { value: 2, label: "frameworks (React 19 & Solid 2) on one stylesheet", href: "/docs", link: "Read setup" },
    { value: 2, label: "tool calls per task, vs 7 with browser automation", href: "/docs/agents", link: "Agent bridge" },
  ]
  return (
    <section class="home-stats" ref={el} aria-label="Sodium in numbers" data-agent-hidden>
      <For each={stats()}>
        {(stat) => (
          <a class="home-stat" href={stat.href}>
            <strong>
              <AnimatedNumber value={seen() ? stat.value : 0} label={stat.label} />
            </strong>
            <span>{stat.label}</span>
            <span class="home-stat-go">
              {stat.link} <ArrowRightIcon />
            </span>
          </a>
        )}
      </For>
    </section>
  )
}

/** Curated mix of tactile micro-interactions and core primitives — every tile is live. */
const GALLERY: { name: string; size?: "tall" | "wide" }[] = [
  { name: "switch" },
  { name: "elastic-slider", size: "wide" },
  { name: "segmented-control", size: "wide" },
  { name: "hold-to-confirm" },
  { name: "floating-dock", size: "wide" },
  { name: "stateful-button" },
  { name: "tabs", size: "wide" },
  { name: "animated-number" },
  { name: "slide-to-confirm", size: "wide" },
  { name: "reaction-bar" },
  { name: "accordion", size: "wide" },
]

const TOUR_SKIP = new Set(["hold-to-confirm", "floating-dock", "stateful-button"])

function GallerySection() {
  const [touring, setTouring] = createSignal(false)
  let stageRef: HTMLDivElement | undefined
  let overlayRef: HTMLDivElement | undefined
  let tourBtn: HTMLButtonElement | undefined
  const tileEls = new Map<string, HTMLElement>()
  let run: AbortController | undefined
  let cursors: StageCursor[] = []

  const stopTour = () => {
    run?.abort()
    run = undefined
    for (const c of cursors) c.hide()
    const old = cursors
    cursors = []
    setTimeout(() => old.forEach((c) => c.destroy()), 400)
    setTouring(false)
  }

  onSettled(() => () => stopTour())

  const toggleTour = async () => {
    if (touring()) return stopTour()
    if (!stageRef || !overlayRef) return
    const signal = (run = new AbortController()).signal
    setTouring(true)

    const queue = GALLERY.map((g) => ({ name: g.name, el: tileEls.get(g.name), steps: parseSteps(playgrounds[g.name]?.steps) }))
      .filter((t): t is { name: string; el: HTMLElement; steps: ReturnType<typeof parseSteps> } => {
        if (!t.el || !t.steps.length || TOUR_SKIP.has(t.name)) return false
        const r = t.el.getBoundingClientRect()
        return r.bottom > 64 && r.top < innerHeight + 120
      })
      .slice(0, 6)

    if (!queue.length) {
      setTouring(false)
      return
    }

    const s = stageRef.getBoundingClientRect()
    const b = tourBtn?.getBoundingClientRect()
    const origin = b ? { x: b.left + b.width / 2 - s.left, y: b.top + b.height / 2 - s.top } : { x: s.width / 2, y: 0 }
    cursors = ["Agent 01", "Agent 02"].map((name, i) => {
      const c = new StageCursor(stageRef!, overlayRef!, name, i % 2 ? "line" : "solid", i % 2 ? -1 : 1)
      c.place(origin.x, origin.y)
      return c
    })

    const takeOver = (event: Event) => {
      if (!(event.target as Element).closest?.("a")) stopTour()
    }
    stageRef.addEventListener("pointerdown", takeOver, { capture: true })
    try {
      const gap = prefersReducedMotion() ? 0 : tokenMs(stageRef, "--sd-duration-fast", 150)
      await Promise.all(
        cursors.map(async (cursor, i) => {
          await sleep(i * gap, signal)
          for (let next = queue.shift(); next; next = queue.shift()) {
            await runSteps(cursor, next.el, next.steps, signal)
          }
          cursor.hide()
        }),
      )
    } catch {
      // Aborted by user interaction or stop button
    } finally {
      stageRef.removeEventListener("pointerdown", takeOver, { capture: true })
      if (run?.signal === signal) stopTour()
    }
  }

  return (
    <section class="home-section" aria-labelledby="gallery-title">
      <header class="home-section-head" data-agent-hidden>
        <div>
          <p class="eyebrow">Live interactive showcase</p>
          <h2 id="gallery-title">Every tile is the real component.</h2>
        </div>
        <div class="home-section-actions">
          <button
            type="button"
            ref={tourBtn}
            class={["home-tour-btn", { running: touring() }]}
            onClick={toggleTour}
            aria-pressed={touring() ? "true" : "false"}
          >
            <Show when={touring()} fallback={<PlayIcon />}>
              <StopIcon />
            </Show>
            <span>{touring() ? "Stop agents" : "Watch agents"}</span>
          </button>
          <a class="home-link" href="/components">
            All {components.filter((c) => !c.block).length} components <ArrowRightIcon />
          </a>
        </div>
      </header>
      <div class="gallery-stage" ref={stageRef}>
        <div class="gallery">
          <For each={GALLERY.filter((g) => playgrounds[g.name] && getItem(g.name))}>
            {(tile) => {
              const item = getItem(tile.name)!
              const defaults = Object.fromEntries((item.controls ?? []).map((c) => [c.name, c.default]))
              return (
                <div class={["tile", tile.size]} ref={(el) => tileEls.set(tile.name, el)}>
                  <div class="tile-demo">
                    <Dynamic component={playgrounds[tile.name].Demo} v={defaults} />
                  </div>
                  <a class="tile-label" href={`/components/${tile.name}`} data-vt-title={`/components/${tile.name}`} data-agent-hidden>
                    {item.title}
                  </a>
                  <a class="tile-go" href={`/components/${tile.name}`} aria-label={`Open ${item.title}`} data-agent-hidden>
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M5 11 11 5M6 5h5v5" />
                    </svg>
                  </a>
                </div>
              )
            }}
          </For>
          <a class="tile tile-more" href="/components" data-agent-hidden>
            <strong>All {components.filter((c) => !c.block).length} components</strong>
            <span class="muted">Live primitives, tactile interactions, and agent UI.</span>
            <span class="tile-go" aria-hidden="true">
              <ArrowRightIcon />
            </span>
          </a>
        </div>
        <div class="stage-overlay" ref={overlayRef} aria-hidden="true" />
      </div>
    </section>
  )
}

export { Home }
