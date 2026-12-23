import { createMemo, createSignal, For, onSettled, Show } from "solid-js"
import { Button } from "@/components/ui/button"
import { DotMatrix } from "@/components/ui/dot-matrix"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"
import { parseBezier } from "@/lib/sodium-cubic-bezier"
import { motionLink } from "@/lib/sodium-motion-studio"
import type { SodiumToken } from "../../sodium/registry/tokens.ts"
import { TextBlock } from "../lib/text-block"
import { CopyIcon } from "../lib/copy"
import { framework, FrameworkSwitch } from "../lib/framework"
import {
  framesCommand,
  groupId,
  motionCss,
  panelClasses,
  themeModeExample,
  themePrompt,
  themeTailwind,
  tokenExample,
  tokenGroups,
  tokensFor,
  tokenValue,
} from "../lib/foundations"
import { Mode, previewPalette, ThemeKnobs, ThemePresets } from "../lib/theme-controls"
import { defaultTheme, readAppearance, themeCss, themeUrl, themeVars, type ThemeSettings } from "../lib/theme-settings"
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

function curvePoints(easing: string, steps: number) {
  const animation = new Animation(new KeyframeEffect(null, [], { duration: steps, easing, fill: "both" }))
  return Array.from({ length: steps + 1 }, (_, step) => {
    animation.currentTime = step
    return animation.effect!.getComputedTiming().progress!
  })
}
const curvePath = (easing: string) =>
  curvePoints(easing, 100)
    .map((progress, x) => `${x ? "L" : "M"}${x} ${(40 - 40 * progress).toFixed(2)}`)
    .join(" ")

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

const exposures = 28

function Exposure(props: { easing: string; playing: boolean }) {
  return (
    <span class={["motion-exposure", { playing: props.playing }]}>
      <For each={curvePoints(props.easing, exposures)}>
        {(progress, step) => <i style={{ left: `${progress * 100}%`, "--step": step() / exposures }} />}
      </For>
    </span>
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

const typography = Object.fromEntries(tokensFor("Typography").map((token) => [token.cssVar, token.value]))

function ThemeSample(props: { dark: boolean; settings: ThemeSettings }) {
  const initial = { name: "Atlas", sync: true }
  const [project, setProject] = createSignal(initial)
  const [draft, setDraft] = createSignal(initial)
  const changed = () => draft().name !== project().name || draft().sync !== project().sync
  return (
    <form
      class="theme-sample"
      aria-label="Project settings preview"
      data-theme={props.dark ? "dark" : "light"}
      style={{ ...typography, ...previewPalette(props.dark), ...themeVars(props.settings) }}
      onSubmit={(event) => {
        event.preventDefault()
        const name = draft().name.trim()
        if (!name) return
        const next = { ...draft(), name }
        setProject(next)
        setDraft(next)
      }}
    >
      <div class="theme-project">
        <DotMatrix pattern="ripple" decorative />
        <strong>{project().name}</strong>
        <span role="status" data-synced={!changed() && project().sync ? "" : undefined}>
          {changed() ? "Unsaved" : project().sync ? "Synced" : "Local only"}
        </span>
      </div>
      <label class="theme-name">
        Project name
        <Input value={draft().name} onValueChange={(name) => setDraft((prev) => ({ ...prev, name }))} />
      </label>
      <label class="theme-sync">
        Sync project
        <Switch checked={draft().sync} onCheckedChange={(sync) => setDraft((prev) => ({ ...prev, sync }))} />
      </label>
      <div class="theme-actions">
        <Button type="button" variant="ghost" onClick={() => setDraft(project())}>
          Cancel
        </Button>
        <Button type="submit" disabled={!draft().name.trim()}>
          Save changes
        </Button>
      </div>
    </form>
  )
}

export function Theming() {
  const [mode, setMode] = createSignal<boolean>()
  const dark = () => mode() ?? theme() === "dark"
  const readSettings = () => readAppearance(new URLSearchParams(location.search)) ?? defaultTheme
  const [settings, setSettings] = createSignal<ThemeSettings>(readSettings)
  const commit = (next: ThemeSettings) => {
    setSettings(next)
    const url = themeUrl(next, location.href)
    if (url !== location.href) history.replaceState(history.state, "", url)
  }
  onSettled(() => {
    const sync = () => setSettings(readSettings())
    window.addEventListener("popstate", sync)
    window.addEventListener("collectionnavigation", sync)
    return () => {
      window.removeEventListener("popstate", sync)
      window.removeEventListener("collectionnavigation", sync)
    }
  })
  return (
    <article class="doc guide foundations" data-agent-hidden>
      <Header path="/docs/theming" />
      <ThemePresets settings={settings()} onChange={commit} />
      <div class="foundation-bar">
        <Mode dark={dark()} change={setMode} />
        <div class="theme-tools">
          <Button variant="ghost" size="sm" aria-label="Reset theme" onClick={() => commit(defaultTheme)}>
            <ResetIcon />
            Reset
          </Button>
          <Button variant="ghost" size="sm" onClick={() => notifyCopy(themeUrl(settings()), "Copied theme link")}>
            <CopyIcon />
            Copy theme link
          </Button>
        </div>
      </div>
      <div class="theme-editor">
        <ThemeSample dark={dark()} settings={settings()} />
        <ThemeKnobs settings={settings()} onChange={setSettings} onCommit={commit} onPreview={setMode} />
      </div>
      <h2 id="theme-css">Use your theme</h2>
      <p>Paste the CSS after your Sodium theme import or copy the prompt for your agent.</p>
      <Tabs defaultValue="css" class="theme-exports">
        <TabsList variant="underline" aria-label="Theme export">
          <TabsTab value="css">CSS</TabsTab>
          <TabsTab value="tailwind">Tailwind v4</TabsTab>
          <TabsTab value="prompt">Agent Prompt</TabsTab>
        </TabsList>
        <TabsPanel value="css">
          <TextBlock text={themeCss(settings())} />
        </TabsPanel>
        <TabsPanel value="tailwind">
          <TextBlock text={themeTailwind(settings())} />
        </TabsPanel>
        <TabsPanel value="prompt">
          <TextBlock text={themePrompt(settings())} />
        </TabsPanel>
      </Tabs>

      <h2 id="theme-mode">Switch color schemes</h2>
      <p>Pass the user’s choice to this function from a theme switcher in React or Solid.</p>
      <TextBlock title="theme.ts" text={themeModeExample} />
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
  const studio = createMemo(() => {
    const points = parseBezier(curve().value)
    if (!points) return
    return motionLink(new URL("/templates/motion-studio", location.origin).href, {
      curve: points,
      reference: [0, 0, 1, 1],
      duration: parseFloat(durations.find((token) => token.cssVar === duration())!.value),
      time: 0.36,
      scene: "trace",
      speed: slow() ? "0.25" : "1",
    })
  })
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
                  <For each={[run()]}>
                    {(count) => (
                      <>
                        <Show when={label === "Standard"}>
                          <Exposure easing={curve().value} playing={count > 0} />
                        </Show>
                        <span class={["motion-marker", { playing: count > 0 }]} />
                      </>
                    )}
                  </For>
                </div>
              </div>
            )}
          </For>
        </div>
        <p class="motion-caption">
          The trail marks where the dot was at {exposures} equal steps in time. Tight marks are slow. Wide gaps are
          fast.
        </p>
        <p class="system-motion">Your device requests reduced motion. Both examples use a fade.</p>
      </div>
      <Show when={studio()}>
        {(link) => (
          <p>
            <a href={link()}>Edit this curve in Motion Studio</a>
          </p>
        )}
      </Show>
      <h2 id="motion-css">Animate an indicator</h2>
      <p>
        Apply <code>indicator</code> to the moving surface and keep the button in place. The duration menu shows desktop
        and touch timings in that order. Slow playback only affects the preview.
      </p>
      <TextBlock title="app.css" text={sample()} />
      <h2 id="product-video">Make a product video</h2>
      <p>
        Preview <a href="/frames/#/canary-rollout">Canary Rollout</a> in <a href="/frames/">Sodium Frames</a> to see a
        release reach a thousand servers. To try the full sequence, run this command from the Sodium repository with
        Node 24.3 or later.
      </p>
      <TextBlock text={framesCommand} />
      <p>
        Open <code>release-day/index.html</code> to play the film. The <a href="/frames/#/guide">Frames quick start</a>{" "}
        shows how to change the timing or use your own recording.
      </p>
    </article>
  )
}
