import { createSignal, For, onSettled } from "solid-js"
import { ArrowIcon } from "../lib/icons"
import { triggerImpact, useVisibleMotion } from "../lib/home-feel"
import "./home-mcp.css"

const STEPS = ["Prompt", "Capture", "Finding", "Fix", "Compare"] as const
const FIX_STEP = 3
const FINAL_STEP = STEPS.length - 1
// Each row stays on screen once revealed. Give the finding and the CSS change
// more time to read than the initial prompt.
const STEP_DELAYS = [1800, 1800, 2600, 2000] as const

// Sampled from sodium_capture's watched rect/transform trace of #mcp-save.
// The 128 × 48 button moves under a stationary pointer at (0.5, 0.9).
// The fixed capture has one unchanged hover frame, repeated for comparison.
const BEFORE_FRAMES = [
  { ms: 32, offset: 0 },
  { ms: 331, offset: -7.4 },
  { ms: 364, offset: -1.8 },
  { ms: 398, offset: -7 },
] as const

function Filmstrip(props: { fixed?: boolean }) {
  return (
    <div
      class="mcp-filmstrip"
      role="group"
      aria-label={props.fixed ? "After: stable hit target" : "Before: hover jitter"}
    >
      <For each={BEFORE_FRAMES}>
        {(frame, i) => {
          const finding = () => !props.fixed && i() === 1
          return (
            <div class="mcp-frame-item" data-finding={finding() ? "true" : undefined}>
              <div class="mcp-frame">
                <div class="mcp-frame-art">
                  <span
                    class="mcp-save mcp-frame-button"
                    data-fixed={props.fixed ? "true" : undefined}
                    data-frame-hover={props.fixed ? "true" : undefined}
                    style={{ "--frame-offset": props.fixed ? 0 : frame.offset }}
                  >
                    Save
                  </span>
                  <svg class="mcp-frame-cursor" viewBox="0 0 16 20" aria-hidden="true">
                    <path d="M1 1 14 12 8 13 5 19Z" />
                  </svg>
                </div>
              </div>
              <span class="mcp-frame-time">{frame.ms} ms</span>
            </div>
          )
        }}
      </For>
    </div>
  )
}

export function HomeMcp() {
  let root: HTMLElement | undefined
  let panes: HTMLDivElement | undefined
  let save: HTMLButtonElement | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let pointer: { x: number; y: number } | undefined
  let hoverFrame: number | undefined
  let visible = false
  let hovered = false
  let focused = false
  const [reduced, setReduced] = createSignal(matchMedia("(prefers-reduced-motion: reduce)").matches)
  const [step, setStep] = createSignal(matchMedia("(prefers-reduced-motion: reduce)").matches ? FINAL_STEP : 0)
  const fixed = () => step() >= FIX_STEP
  const [saved, setSaved] = createSignal(false)

  // A compositor transform can move a hit target without a fresh browser
  // pointer event. Re-hit-test the stationary pointer while it is near the
  // intentionally broken button, so the actual hover loop remains observable.
  const stopHover = () => {
    if (hoverFrame !== undefined) cancelAnimationFrame(hoverFrame)
    hoverFrame = undefined
    if (save) delete save.dataset.liveHover
  }
  const sampleHover = () => {
    hoverFrame = undefined
    if (!pointer || !save || fixed() || reduced()) {
      stopHover()
      return
    }
    const target = document.elementFromPoint(pointer.x, pointer.y)
    if (save.contains(target)) {
      if (!save.dataset.liveHover) save.dataset.liveHover = "true"
    } else delete save.dataset.liveHover
    const rect = save.getBoundingClientRect()
    if (pointer.x >= rect.left && pointer.x <= rect.right && pointer.y >= rect.top - 8 && pointer.y <= rect.bottom + 8)
      hoverFrame = requestAnimationFrame(sampleHover)
  }
  const movePointer = (event: PointerEvent) => {
    if (event.pointerType === "touch") return
    pointer = { x: event.clientX, y: event.clientY }
    if (hoverFrame === undefined) sampleHover()
  }
  const leavePointer = () => {
    pointer = undefined
    stopHover()
  }

  const sync = (current = step()) => {
    clearTimeout(timer)
    if (!visible || hovered || focused || reduced() || current >= FINAL_STEP) return
    timer = setTimeout(() => choose(current + 1), STEP_DELAYS[current])
  }
  const choose = (next: number) => {
    const applied = !fixed() && next >= FIX_STEP
    setStep(next)
    if (applied) {
      stopHover()
      triggerImpact(save)
    }
    sync(next)
  }
  const replay = () => {
    setSaved(false)
    choose(0)
  }

  useVisibleMotion(
    () => root,
    (active) => {
      visible = active
      if (!active) leavePointer()
      sync()
    },
  )
  onSettled(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    const change = () => {
      setReduced(motion.matches)
      if (motion.matches) choose(FINAL_STEP)
      else sync()
    }
    motion.addEventListener("change", change)
    // A stationary pointer can already be inside the pane when it mounts.
    hovered = panes?.matches(":hover") ?? false
    focused = panes?.contains(document.activeElement) ?? false
    sync()
    return () => {
      clearTimeout(timer)
      stopHover()
      motion.removeEventListener("change", change)
    }
  })

  return (
    <section
      class="home-band home-mcp"
      data-tone="contrast"
      ref={root}
      data-step={step()}
      aria-labelledby="home-mcp-title"
    >
      <div class="home-band-inner">
        <header class="home-editorial-head mcp-heading" data-agent-hidden>
          <h2 id="home-mcp-title">Sodium MCP</h2>
          <div>
            <p>Let your coding agent record and inspect UI interactions and motion in a real browser.</p>
            <a class="home-link" href="/docs/mcp">
              Read the docs <ArrowIcon />
            </a>
          </div>
        </header>
        <div
          class="mcp-panes"
          ref={panes}
          onPointerEnter={(event) => {
            if (event.pointerType === "touch") return
            hovered = true
            sync()
          }}
          onPointerLeave={() => {
            hovered = false
            sync()
          }}
          onFocusIn={() => {
            focused = true
            sync()
          }}
          onFocusOut={(event) => {
            focused = event.currentTarget.contains(event.relatedTarget as Node | null)
            sync()
          }}
        >
          <div
            class="mcp-stage"
            data-fixed={fixed() ? "true" : "false"}
            onPointerMove={movePointer}
            onPointerLeave={leavePointer}
          >
            <div class="mcp-stage-head" data-agent-hidden>
              <span>{fixed() ? "Fix applied" : "Before fix"}</span>
              <button
                type="button"
                class="mcp-replay"
                onClick={replay}
                disabled={reduced()}
                aria-label="Replay hover bug"
              >
                <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M3 6a5.5 5.5 0 1 1 .5 6M3 2v4h4" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                Replay
              </button>
            </div>
            <div class="mcp-stage-center">
              <button
                type="button"
                class="mcp-save"
                id="mcp-save"
                ref={save}
                data-fixed={fixed() ? "true" : "false"}
                onClick={() => setSaved(true)}
              >
                Save
              </button>
              <p class="mcp-stage-hint" aria-live="polite" data-agent-hidden>
                {saved()
                  ? "Saved."
                  : fixed()
                    ? "Hover the bottom edge again. It stays put."
                    : "Hover the bottom edge of the Save button."}
              </p>
            </div>
          </div>
          <div class="mcp-transcript" data-agent-hidden>
            <div
              class="mcp-step-controls"
              role="group"
              aria-label="Transcript steps"
              onKeyDown={(event) => {
                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) || reduced()) return
                event.preventDefault()
                const next =
                  event.key === "Home"
                    ? 0
                    : event.key === "End"
                      ? FINAL_STEP
                      : Math.max(0, Math.min(FINAL_STEP, step() + (event.key === "ArrowRight" ? 1 : -1)))
                choose(next)
                event.currentTarget.querySelectorAll<HTMLButtonElement>("button")[next]?.focus()
              }}
            >
              <For each={STEPS}>
                {(label, i) => (
                  <button
                    type="button"
                    aria-current={step() === i() ? "step" : undefined}
                    disabled={reduced()}
                    onClick={() => choose(i())}
                  >
                    {label}
                  </button>
                )}
              </For>
            </div>
            <div class="mcp-log" aria-label="Agent transcript">
              <div class="mcp-step mcp-prompt" data-visible="true">
                <p>The Save button flickers when I hover its bottom edge.</p>
              </div>
              <div class="mcp-step" data-visible={step() >= 1 ? "true" : "false"}>
                <pre class="mcp-call">
                  <code>{`sodium_capture({
  action: { kind: "path", target: "#mcp-save",
    points: [{x:.5,y:.9}, {x:.5,y:.9}] },
  region: "target", show_cursor: true,
  save_as: "before"
})`}</code>
                </pre>
              </div>
              <div class="mcp-step" data-visible={step() >= 2 ? "true" : "false"}>
                <Filmstrip />
                <p class="mcp-finding">
                  <span aria-hidden="true" /> At 331 ms the pointer leaves the target. Hover ends and the button drops
                  back.
                </p>
              </div>
              <div class="mcp-step" data-visible={step() >= FIX_STEP ? "true" : "false"}>
                <pre class="mcp-diff">
                  <code>
                    <span class="mcp-remove">- transform: translateY(-8px);</span>
                    {"\n"}
                    <span class="mcp-add">+ background: var(--mcp-hover);</span>
                  </code>
                </pre>
              </div>
              <div class="mcp-step" data-visible={step() >= FINAL_STEP ? "true" : "false"}>
                <pre class="mcp-call">
                  <code>{`sodium_compare({
  baseline: "before", candidate: "after"
})`}</code>
                </pre>
                <Filmstrip fixed />
                <p class="mcp-result">Pointer stays on target in every frame.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
