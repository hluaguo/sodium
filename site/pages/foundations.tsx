import { createMemo, createSignal, For, Show } from "solid-js"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { SodiumToken } from "../../sodium/registry/tokens.ts"
import { TextBlock } from "../lib/text-block"
import { CopyIcon } from "../lib/copy"
import { framework, FrameworkSwitch } from "../lib/framework"
import {
  groupId,
  initialTheme,
  motionCss,
  panelClasses,
  themeCss,
  themeVars,
  themeModeExample,
  tokenExample,
  tokenGroups,
  tokensFor,
  tokenValue,
} from "../lib/foundations"
import { GUIDE_META } from "../lib/guide-list"
import { ResetIcon } from "../lib/icons"
import { notifyCopy } from "../lib/notify"
import { theme } from "../lib/theme"
import { tokenSystem, TokenSystemSwitch } from "../lib/token-system"
import "./foundations.css"

function Header(props: { path: string; tokens?: boolean }) {
  const guide = () => GUIDE_META.find((item) => item.href === props.path)!
  return (
    <header class="doc-head">
      <div class="doc-head-bar">
        <h1>{guide().title}</h1>
        <Show when={props.tokens}>
          <TokenSystemSwitch />
        </Show>
      </div>
      <p>{guide().description}</p>
    </header>
  )
}

function Mode(props: { dark: boolean; change: (dark: boolean) => void }) {
  return (
    <div class="segmented" role="group" aria-label="Preview theme">
      <button type="button" aria-pressed={!props.dark ? "true" : "false"} onClick={() => props.change(false)}>
        Light
      </button>
      <button type="button" aria-pressed={props.dark ? "true" : "false"} onClick={() => props.change(true)}>
        Dark
      </button>
    </div>
  )
}

function previewPalette(dark: boolean) {
  return Object.fromEntries(tokensFor("Color").map((token) => [token.cssVar, tokenValue(token, dark)]))
}

function curvePath(easing: string) {
  const animation = new Animation(new KeyframeEffect(null, [], { duration: 100, easing, fill: "both" }))
  return Array.from({ length: 101 }, (_, x) => {
    animation.currentTime = x
    const progress = animation.effect!.getComputedTiming().progress!
    return `${x ? "L" : "M"}${x} ${(40 - 40 * progress).toFixed(2)}`
  }).join(" ")
}

function Curve(props: { easing: string }) {
  return (
    <svg viewBox="0 -4 100 48" aria-hidden="true" class="foundation-curve">
      <path d="M0 40 100 0" stroke="currentColor" opacity="0.2" stroke-dasharray="3 3" />
      <path
        d={curvePath(props.easing)}
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        vector-effect="non-scaling-stroke"
      />
    </svg>
  )
}

const longestTiming = Math.max(...tokensFor("Timing").map((token) => parseFloat(token.value)))

function Sample(props: { group: string; token: SodiumToken; value: string }) {
  const specimen = () => {
    const value = props.value
    switch (props.group) {
      case "Color":
        return <span class="token-paint" style={{ background: value }} />
      case "Typography":
        return props.token.cssVar.startsWith("--sd-font") ? (
          <span style={{ "font-family": value, "font-size": "1.75rem" }}>Aa 0123</span>
        ) : (
          <span style={{ "font-size": value }}>Sodium Aa</span>
        )
      case "Radii":
        return <span class="token-corner" style={{ "border-start-end-radius": value }} />
      case "Spacing":
        return <span class="token-measure" style={{ width: value }} />
      case "Elevation":
        return <span class="token-shadow" style={{ "box-shadow": value }} />
      case "Easing":
        return <Curve easing={value} />
      default:
        return <span class="token-time" style={{ width: `${(parseFloat(value) / longestTiming) * 100}%` }} />
    }
  }
  return (
    <span class="token-specimen" aria-hidden="true">
      {specimen()}
    </span>
  )
}

export function DesignTokens() {
  const [mode, setMode] = createSignal<boolean>()
  const dark = () => mode() ?? theme() === "dark"
  const tailwind = () => tokenSystem() === "tailwind"
  const name = (token: SodiumToken) => (tailwind() ? token.utility : token.cssVar)
  const reference = (token: SodiumToken) => (tailwind() ? token.utility : `var(${token.cssVar})`)
  const example = () =>
    tailwind() ? `<div ${framework() === "react" ? "className" : "class"}="${panelClasses}">Panel</div>` : tokenExample
  return (
    <article class="doc guide foundations" data-agent-hidden>
      <Header path="/docs/design-tokens" tokens />
      <div class="foundation-bar">
        <span>Choose a token to copy its {tailwind() ? "utility class" : "CSS variable"}.</span>
        <Mode dark={dark()} change={setMode} />
      </div>
      <For each={tokenGroups}>
        {(group) => (
          <section id={groupId(group.name)}>
            <h2>{group.name}</h2>
            <p>{group.summary}</p>
            <div class="token-grid" style={previewPalette(dark())}>
              <For each={group.tokens}>
                {(token) => {
                  const value = () => tokenValue(token, dark())
                  return (
                    <button
                      type="button"
                      class="token-choice"
                      aria-label={`Copy ${reference(token)}`}
                      aria-description={value()}
                      title={`${token.cssVar} · ${token.utility}\n${value()}`}
                      onClick={() => notifyCopy(reference(token), `Copied ${reference(token)}`)}
                    >
                      <Sample group={group.name} token={token} value={value()} />
                      <span class="token-name">
                        {name(token)}
                        <CopyIcon />
                      </span>
                      <span class="token-value">
                        {value()}
                        {token.mobile && ` / ${token.mobile}`}
                      </span>
                    </button>
                  )
                }}
              </For>
            </div>
          </section>
        )}
      </For>
      <h2 id="example">Style a panel</h2>
      <Show when={tailwind()}>
        <FrameworkSwitch />
      </Show>
      <TextBlock text={example()} title={tailwind() ? "Panel.tsx" : "app.css"} />
    </article>
  )
}

export function Theming() {
  const [mode, setMode] = createSignal<boolean>()
  const dark = () => mode() ?? theme() === "dark"
  const [settings, setSettings] = createSignal(initialTheme)
  const [project, setProject] = createSignal("Studio")
  const [draft, setDraft] = createSignal("Studio")
  const controls = [
    { key: "radius", label: "Corner radius", min: 0, max: 24, unit: "px" },
    { key: "height", label: "Control height", min: 28, max: 52, unit: "px" },
    { key: "light", label: "Light mode primary", min: 20, max: 40, unit: "%" },
    { key: "dark", label: "Dark mode primary", min: 72, max: 96, unit: "%" },
  ] as const
  return (
    <article class="doc guide foundations" data-agent-hidden>
      <Header path="/docs/theming" />
      <div class="foundation-bar">
        <Mode dark={dark()} change={setMode} />
        <Button variant="ghost" size="sm" onClick={() => setSettings(initialTheme)}>
          <ResetIcon />
          Reset theme
        </Button>
      </div>
      <div class="theme-editor">
        <form
          class="theme-sample"
          style={{ ...previewPalette(dark()), ...themeVars(settings()), "color-scheme": dark() ? "dark" : "light" }}
          onSubmit={(event) => {
            event.preventDefault()
            if (draft().trim()) setProject(draft().trim())
          }}
        >
          <strong aria-live="polite">{project()}</strong>
          <label>
            Project name
            <Input value={draft()} onValueChange={setDraft} />
          </label>
          <div>
            <Button type="button" variant="secondary" onClick={() => setDraft(project())}>
              Cancel
            </Button>
            <Button type="submit" disabled={!draft().trim()}>
              Save changes
            </Button>
          </div>
        </form>
        <div class="theme-knobs">
          <For each={controls}>
            {(control) => (
              <label>
                <span>{control.label}</span>
                <output>
                  {settings()[control.key]}
                  {control.unit}
                </output>
                <input
                  type="range"
                  aria-label={control.label}
                  min={control.min}
                  max={control.max}
                  step="4"
                  value={settings()[control.key]}
                  onInput={(event) => {
                    if (control.key === "light" || control.key === "dark") setMode(control.key === "dark")
                    setSettings({ ...settings(), [control.key]: event.currentTarget.valueAsNumber })
                  }}
                />
              </label>
            )}
          </For>
        </div>
      </div>
      <h2 id="theme-css">Use your theme</h2>
      <p>
        Copy these overrides into your app stylesheet. The first color in <code>light-dark()</code> applies in light
        mode and the second in dark mode. Sodium sets the color scheme on the document root.
      </p>
      <TextBlock text={themeCss(settings())} title="app.css" />
      <h2 id="theme-mode">Switch color schemes</h2>
      <p>Pass the user’s choice to this function from a theme switcher in React or Solid.</p>
      <TextBlock title="theme.ts" text={themeModeExample} />
      <TextBlock
        title="Agent prompt"
        text={`${GUIDE_META.find((item) => item.href === "/docs/theming")!.prompt}\n\n${themeCss(settings())}`}
      />
    </article>
  )
}

export function Motion() {
  const curves = tokensFor("Easing")
  const durations = tokensFor("Timing").filter((token) => token.mobile && token.property === "transition-duration")
  const [curve, setCurve] = createSignal(curves.find((token) => token.cssVar === "--sd-ease")!)
  const fadeTime = durations.find((token) => token.cssVar === "--sd-duration-fast")!.reducedMotion
  const [duration, setDuration] = createSignal("--sd-duration")
  const [slow, setSlow] = createSignal(false)
  const [run, setRun] = createSignal(0)
  const replay = () => setRun((n) => n + 1)
  const sample = createMemo(() => motionCss(curve().cssVar, duration()))
  return (
    <article class="doc guide foundations" data-agent-hidden>
      <Header path="/docs/motion" />
      <div class="motion-experiment">
        <div class="curve-options" role="group" aria-label="Easing curve">
          <For each={curves}>
            {(token) => (
              <button
                type="button"
                aria-pressed={curve() === token ? "true" : "false"}
                onClick={() => {
                  setCurve(token)
                  replay()
                }}
              >
                <Curve easing={token.value} />
                {token.cssVar.replace("--sd-", "")}
              </button>
            )}
          </For>
        </div>
        <div class="foundation-bar">
          <label>
            Duration
            <select
              value={duration()}
              onChange={(event) => {
                setDuration(event.currentTarget.value)
                replay()
              }}
            >
              <For each={durations}>
                {(token) => (
                  <option value={token.cssVar}>
                    {token.cssVar === "--sd-duration" ? "default" : token.cssVar.replace("--sd-duration-", "")} ·{" "}
                    {token.value} / {token.mobile}
                  </option>
                )}
              </For>
            </select>
          </label>
          <div class="playback">
            <Button
              variant="secondary"
              size="sm"
              aria-pressed={slow() ? "true" : "false"}
              onClick={() => {
                setSlow(!slow())
                replay()
              }}
            >
              Slow ¼×
            </Button>
            <Button size="sm" onClick={replay}>
              <ResetIcon />
              Replay
            </Button>
          </div>
        </div>
        <div
          class="motion-tracks"
          style={{
            "--curve": `var(${curve().cssVar})`,
            "--time": `var(${duration()})`,
            "--fade-time": fadeTime,
            "--speed": slow() ? "4" : "1",
          }}
        >
          <For each={["Standard", "Reduced"]}>
            {(label) => (
              <div>
                <span>{label}</span>
                <div class="motion-rail" aria-hidden="true">
                  <Show when={run()} keyed fallback={<span class="motion-marker" />}>
                    {(_run) => <span class="motion-marker playing" />}
                  </Show>
                </div>
              </div>
            )}
          </For>
        </div>
        <p class="system-motion">Your device requests reduced motion. Both examples use a fade.</p>
      </div>
      <h2 id="motion-css">Animate an indicator</h2>
      <p>
        Apply <code>indicator</code> to the moving surface and keep the button in place. The duration menu shows desktop
        and touch timings in that order. Slow playback only affects the preview.
      </p>
      <TextBlock title="app.css" text={sample()} />
    </article>
  )
}
