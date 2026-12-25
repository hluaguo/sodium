import { createMemo, createSignal, For, Show } from "solid-js"
import { usePageCommands } from "../lib/commands"
import { CopyButton } from "../lib/copy"
import { faults, fixSkill, type FaultId } from "../lib/fix-faults"
import { prefersReducedMotion } from "../lib/motion"
import { InvoiceScreen, type FixScreen } from "./fix-screen"
import "./fix.css"

function Command() {
  return (
    <div class="fix-command">
      <code>
        <For each={fixSkill.install.split(/ (?=--)/)}>
          {(part) => (
            <>
              <span>{part}</span>{" "}
            </>
          )}
        </For>
      </code>
      <CopyButton label="Copy" variant="primary" text={() => fixSkill.install} />
    </div>
  )
}

export function FixPage() {
  const asksForLess = prefersReducedMotion()
  const [fixed, setFixed] = createSignal(asksForLess)
  const [selected, setSelected] = createSignal<FaultId>("open")
  const fault = createMemo(() => faults.find(({ id }) => id === selected())!)
  let screen: FixScreen | undefined
  const flip = () => {
    const next = !fixed()
    setFixed(next)
    if (!screen?.hovered() && (next || !prefersReducedMotion())) screen?.play(selected())
  }
  usePageCommands(() => [
    {
      id: "fix-flip",
      label: fixed() ? "Show the screen before" : "Show the fixed screen",
      detail: "Flip between the two versions",
      key: "f",
      keywords: ["before", "after", "flip", "fix"],
      run: flip,
    },
  ])

  return (
    <div class="fix-page">
      <header class="fix-head" data-agent-hidden>
        <div>
          <h1>Use this screen. Then flip it.</h1>
          <p>It works. Six things feel wrong.</p>
        </div>
        <div class="fix-start">
          <p>Find and fix the same faults in your project</p>
          <Command />
        </div>
      </header>

      <div class="fix-stage" data-version={fixed() ? "after" : "before"}>
        <button
          type="button"
          class="fix-flip"
          role="switch"
          aria-checked={fixed() ? "true" : "false"}
          aria-label="After, the fixed version"
          aria-keyshortcuts="F"
          data-agent-hidden
          onClick={flip}
        >
          <span>Before</span>
          <span>After</span>
          <kbd>F</kbd>
        </button>
        <InvoiceScreen
          fixed={fixed()}
          reduced={selected() === "reduced"}
          onUse={(id) => setSelected((now) => (now === "reduced" ? now : id))}
          onFlip={flip}
          ref={(api) => (screen = api)}
        />
        <section class="fix-faults" aria-label="What feels wrong" data-agent-hidden>
          <p class="fix-hint">
            <Show when={asksForLess} fallback="Do these by hand, or press one to watch it.">
              Your system asks for less motion, so you start on After. Before ignores that setting.
            </Show>
          </p>
          <ol>
            <For each={faults}>
              {(entry) => (
                <li>
                  <button
                    type="button"
                    aria-current={selected() === entry.id ? "true" : undefined}
                    onClick={() => {
                      setSelected(entry.id)
                      screen?.play(entry.id)
                    }}
                  >
                    <span>{entry.action}</span>
                  </button>
                </li>
              )}
            </For>
          </ol>
          <div class="fix-detail">
            <h2>{fault().action}</h2>
            <p>{fixed() ? fault().fixed : fault().problem}</p>
          </div>
        </section>
        <div class="fix-code" data-agent-hidden>
          <For each={["before", "after"] as const}>
            {(side) => (
              <figure data-side={side}>
                <figcaption>{side === "before" ? "Before" : "After"}</figcaption>
                <pre>
                  <code>{fault()[side] || "No rule at all"}</code>
                </pre>
              </figure>
            )}
          </For>
        </div>
      </div>

      <section class="fix-yours" aria-labelledby="fix-yours" data-agent-hidden>
        <h2 id="fix-yours">Now fix yours</h2>
        <ol>
          <li>
            <h3>Add the skill</h3>
            <p>Run this in your project. It teaches Claude Code, Codex or Cursor what you just felt.</p>
            <Command />
          </li>
          <li>
            <h3>Paste this prompt</h3>
            <blockquote>{fixSkill.prompt}</blockquote>
            <CopyButton label="Copy prompt" variant="secondary" text={() => fixSkill.prompt} />
          </li>
          <li>
            <h3>Let your agent watch the result</h3>
            <p>
              Reading code can’t show how a menu feels. With Sodium MCP connected, your agent opens your app in a
              browser, records the same click before and after, and compares the frames.
            </p>
            <a href="/docs/mcp#connect">Connect Sodium MCP</a>
          </li>
        </ol>
      </section>
    </div>
  )
}
