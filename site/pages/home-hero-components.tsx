import { createSignal, For, lazy, Loading, Match, onSettled, Switch } from "solid-js"
import { getItem } from "../lib/catalog.ts"
import { Button } from "@/components/ui/button"
import type { DynamicIslandMode } from "@/components/ui/dynamic-island"
import type { DotMatrixStatus } from "@/components/ui/dot-matrix"
import type { ToolCallStatus } from "@/components/ui/tool-call"
import type { BackgroundRun } from "@/components/ui/run-status"
import { heroComponents, type HeroComponentName, type HeroDemo } from "./home-hero-list"

export { heroComponents, type HeroComponentName, type HeroDemo }

const DynamicIsland = lazy(() => import("@/components/ui/dynamic-island").then((m) => ({ default: m.DynamicIsland })))
const SplitFlap = lazy(() => import("@/components/ui/split-flap").then((m) => ({ default: m.SplitFlap })))
const FlipCard = lazy(() => import("@/components/ui/flip-card").then((m) => ({ default: m.FlipCard })))
const DotMatrix = lazy(() => import("@/components/ui/dot-matrix").then((m) => ({ default: m.DotMatrix })))
const TextMorph = lazy(() => import("@/components/ui/text-morph").then((m) => ({ default: m.TextMorph })))
const AnimatedNumber = lazy(() =>
  import("@/components/ui/animated-number").then((m) => ({ default: m.AnimatedNumber })),
)
const ThinkingIndicator = lazy(() =>
  import("@/components/ui/thinking-indicator").then((m) => ({ default: m.ThinkingIndicator })),
)
const ToolCall = lazy(() => import("@/components/ui/tool-call").then((m) => ({ default: m.ToolCall })))
const RunStatus = lazy(() => import("@/components/ui/run-status").then((m) => ({ default: m.RunStatus })))
const HeroOtpDemo = lazy(() =>
  import("@/components/ui/otp-input").then(({ OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot }) => ({
    default: (props: { value: string; onValueChange: (value: string) => void }) => (
      <OTPInput
        aria-label="Verification code"
        maxLength={6}
        pattern="digits"
        value={props.value}
        onValueChange={props.onValueChange}
      >
        <OTPInputGroup>
          <OTPInputSlot index={0} />
          <OTPInputSlot index={1} />
          <OTPInputSlot index={2} />
        </OTPInputGroup>
        <OTPInputSeparator>−</OTPInputSeparator>
        <OTPInputGroup>
          <OTPInputSlot index={3} />
          <OTPInputSlot index={4} />
          <OTPInputSlot index={5} />
        </OTPInputGroup>
      </OTPInput>
    ),
  })),
)

const preloaders: Record<HeroComponentName, () => Promise<unknown>> = {
  "dynamic-island": () => DynamicIsland.preload(),
  "split-flap": () => SplitFlap.preload(),
  "flip-card": () => FlipCard.preload(),
  "dot-matrix": () => DotMatrix.preload(),
  "text-morph": () => TextMorph.preload(),
  "otp-input": () => HeroOtpDemo.preload(),
  "animated-number": () => AnimatedNumber.preload(),
  "thinking-indicator": () => ThinkingIndicator.preload(),
  "tool-call": () => ToolCall.preload(),
  "run-status": () => RunStatus.preload(),
}

export function preloadHeroComponent(name: HeroComponentName) {
  void preloaders[name]().catch(() => {})
}

const modes: DynamicIslandMode[] = ["idle", "activity", "timer", "expanded"]
const messages = ["SODIUM", "HUMANS", "AGENTS"]
const phrases = ["humans", "agents", "design", "motion"]
const registryTitle = (name: string) => getItem(name)?.title ?? name
const inspectSodium = () => ["input", "button", "dialog"].map(registryTitle).join(" · ")
const uxPriorities = [
  { id: "entry", label: "Quick entry", parts: ["input", "button"], advice: "Keep routine edits inline." },
  { id: "review", label: "Review first", parts: ["dialog", "button"], advice: "Show the impact before confirming." },
] as const
type UXPriority = (typeof uxPriorities)[number]
const fieldRuns: BackgroundRun[] = [
  { id: "gather", title: "Gather dots", status: "complete" },
  { id: "ripple", title: "Send ripple", status: "complete" },
]
export function HeroDemoComponent(props: { demo: HeroDemo }) {
  let body!: HTMLDivElement
  let version = 0
  let good = true
  const [mode, setMode] = createSignal<DynamicIslandMode>("idle")
  const [paused, setPaused] = createSignal(false)
  const [seconds, setSeconds] = createSignal(0)
  const [word, setWord] = createSignal(0)
  const [status, setStatus] = createSignal<DotMatrixStatus>("loading")
  const [code, setCode] = createSignal("")
  const [count, setCount] = createSignal(0)
  const [thought, setThought] = createSignal(false)
  const [toolStatus, setToolStatus] = createSignal<ToolCallStatus>("pending")
  const [registryResult, setRegistryResult] = createSignal("")
  const [proposalStatus, setProposalStatus] = createSignal<ToolCallStatus>("awaiting")
  const [priority, setPriority] = createSignal<UXPriority>()
  const [proposal, setProposal] = createSignal("")
  const [runs, setRuns] = createSignal(fieldRuns)
  const click = (selector: string) => body.querySelector<HTMLButtonElement>(selector)?.click()
  const sequence = (steps: readonly (readonly [number, () => void])[]) => {
    const token = ++version
    for (const [ms, run] of steps)
      props.demo.after(ms, () => {
        if (token === version) run()
      })
  }
  const advanceIsland = () => {
    version++
    setMode(modes[(modes.indexOf(mode()) + 1) % modes.length]!)
  }
  const flip = () => setWord((value) => (value + 1) % messages.length)
  const runMatrix = () => {
    const result = good ? "success" : "error"
    good = !good
    setStatus(props.demo.reduced() ? result : "loading")
    sequence([[1700, () => setStatus(result)]])
  }
  const enterCode = () => {
    const sample = "428913"
    if (props.demo.reduced()) {
      setCode(sample)
      return
    }
    setCode("")
    sequence(
      Array.from({ length: sample.length }, (_, i) => [(i + 1) * 260, () => setCode(sample.slice(0, i + 1))] as const),
    )
  }
  const think = () => {
    setThought(props.demo.reduced())
    sequence([
      [
        1500,
        () => {
          props.demo.fieldEffect("ripple")
          setThought(true)
        },
      ],
    ])
  }
  const finishLookup = () => {
    setRegistryResult(inspectSodium())
    setToolStatus("complete")
  }
  const readRegistry = () => {
    if (props.demo.reduced()) finishLookup()
    else {
      setToolStatus("running")
      props.demo.fieldEffect("gather")
      props.demo.after(520, finishLookup)
    }
  }
  const recommend = (choice: UXPriority) => {
    setPriority(choice)
    finishLookup()
    const finish = () => {
      setProposal(`${choice.parts.map(registryTitle).join(" + ")}. ${choice.advice}`)
      setProposalStatus("complete")
      props.demo.fieldEffect("ripple")
      click('.hero-tool-proposal [data-slot="collapsible-trigger"][aria-expanded="false"]')
    }
    if (props.demo.reduced()) finish()
    else {
      setProposalStatus("running")
      sequence([[620, finish]])
    }
  }
  const runField = (id?: string) => {
    if (props.demo.reduced()) return
    const setRunning = (active: string) =>
      setRuns(fieldRuns.map((run) => (run.id === active ? { ...run, status: "running" } : run)))
    const start = id === "ripple" ? "ripple" : "gather"
    setRunning(start)
    props.demo.fieldEffect(start)
    if (id) sequence([[820, () => setRuns(fieldRuns)]])
    else
      sequence([
        [
          520,
          () => {
            setRunning("ripple")
            props.demo.fieldEffect("ripple")
          },
        ],
        [1400, () => setRuns(fieldRuns)],
      ])
  }
  onSettled(() => {
    const demo = props.demo
    const clock = () => {
      if (!paused() && (mode() === "timer" || mode() === "expanded")) setSeconds((n) => n + 1)
      demo.after(1000, clock)
    }
    if (demo.name === "dynamic-island") demo.after(1000, clock)
    demo.play = () => {
      switch (demo.name) {
        case "dynamic-island":
          sequence([
            [0, () => setMode("activity")],
            [1000, () => setMode("timer")],
            [2000, () => setMode("expanded")],
            [4200, () => setMode("idle")],
          ])
          break
        case "split-flap":
          flip()
          sequence([[1800, flip]])
          break
        case "flip-card":
          sequence([
            [500, () => click("[data-flip-controls] > button")],
            [2100, () => click("[data-flip-controls] > button")],
          ])
          break
        case "dot-matrix":
          runMatrix()
          break
        case "text-morph":
          sequence([
            [600, () => click("[data-sd-text-morph-actions] button:nth-child(2)")],
            [2000, () => click("[data-sd-text-morph-actions] button:nth-child(3)")],
          ])
          break
        case "otp-input":
          enterCode()
          break
        case "thinking-indicator":
          think()
          break
        case "tool-call":
          readRegistry()
          break
        case "run-status":
          runField()
          break
      }
    }
    return () => {
      demo.play = undefined
    }
  })
  return (
    <div
      class="hero-demo"
      ref={body}
      onClick={(event) => {
        if (!event.isTrusted) return
        if (props.demo.name === "tool-call") {
          if ((event.target as Element).closest('.hero-tool-lookup [data-slot="collapsible-trigger"]')) readRegistry()
        } else if (props.demo.name === "run-status") {
          if ((event.target as Element).closest("[data-sd-run-status]")) runField()
        } else if (!["otp-input", "dot-matrix", "thinking-indicator"].includes(props.demo.name)) version++
      }}
    >
      <Loading>
        <Switch>
          <Match when={props.demo.name === "dynamic-island"}>
            <div class="hero-island">
              <DynamicIsland
                mode={mode()}
                onModeChange={(value) => {
                  version++
                  setMode(value)
                }}
                seconds={seconds()}
                paused={paused()}
                onPausedChange={setPaused}
                activityLabel="Building 2/3"
                showModes={false}
              />
              <Button
                class="hero-island-cycle"
                variant="ghost"
                aria-label="Cycle live status"
                onClick={advanceIsland}
              />
            </div>
          </Match>
          <Match when={props.demo.name === "split-flap"}>
            <div class="hero-flap-control">
              <SplitFlap
                columns={6}
                rows={1}
                messages={messages}
                value={word()}
                onValueChange={setWord}
                showControls={false}
              />
              <Button class="hero-flap-cycle" variant="ghost" aria-label="Cycle split flap message" onClick={flip} />
            </div>
          </Match>
          <Match when={props.demo.name === "flip-card"}>
            <FlipCard
              label="Sodium specimen"
              front={() => (
                <>
                  <div class="hero-specimen-index">
                    <span>11</span>
                    <span>Na</span>
                  </div>
                  <span class="hero-specimen-symbol">NA</span>
                  <div class="hero-specimen-index">
                    <strong>Sodium</strong>
                    <span>22.990</span>
                  </div>
                </>
              )}
              back={() => <span class="hero-specimen-back">SODIUM</span>}
            />
          </Match>
          <Match when={props.demo.name === "dot-matrix"}>
            <Button variant="ghost" class="hero-matrix-control" aria-label="Run dot matrix" onClick={runMatrix}>
              <DotMatrix pattern="spiral" status={status()} size="lg" />
            </Button>
          </Match>
          <Match when={props.demo.name === "text-morph"}>
            <TextMorph phrases={phrases} label="Cycle text morph" />
          </Match>
          <Match when={props.demo.name === "otp-input"}>
            <div class="hero-otp" onFocusIn={() => version++}>
              <HeroOtpDemo
                value={code()}
                onValueChange={(value) => {
                  version++
                  setCode(value)
                }}
              />
            </div>
            <output aria-live="polite">{code().length === 6 ? "✓ Verified" : "Enter code"}</output>
          </Match>
          <Match when={props.demo.name === "animated-number"}>
            <Button
              variant="ghost"
              class="hero-number-control"
              aria-label="Count clicks"
              onClick={() => setCount((n) => (n + 1) % 10000)}
            >
              <span class="hero-number-well">
                <For each={[1000, 100, 10, 1]}>
                  {(place) => (
                    <AnimatedNumber label={`Clicks, place ${place}`} value={Math.floor(count() / place) % 10} />
                  )}
                </For>
              </span>
              <span>clicks</span>
            </Button>
          </Match>
          <Match when={props.demo.name === "thinking-indicator"}>
            <Button variant="ghost" class="hero-thinking-control" aria-label="Replay agent thinking" onClick={think}>
              <ThinkingIndicator label="Reading the field…" done={thought()} doneLabel="Field read" />
            </Button>
          </Match>
          <Match when={props.demo.name === "tool-call"}>
            <div class="hero-tool-trace">
              <div class="hero-tool-lookup">
                <ToolCall
                  name="read_sodium_registry"
                  status={toolStatus()}
                  output={registryResult() || "Reading the catalog…"}
                />
              </div>
              <div class="hero-tool-proposal">
                <ToolCall
                  name="suggest_pattern"
                  status={proposalStatus()}
                  output={proposal() || "Waiting for your choice"}
                />
              </div>
              <div class="hero-tool-choices" role="group" aria-label="UI priority">
                <For each={uxPriorities}>
                  {(choice) => (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-pressed={choice === priority() ? "true" : "false"}
                      onClick={() => recommend(choice)}
                    >
                      {choice.label}
                    </Button>
                  )}
                </For>
              </div>
            </div>
          </Match>
          <Match when={props.demo.name === "run-status"}>
            <div class="hero-run-stage">
              <RunStatus runs={runs()} label="Field runs" onOpenRun={runField} />
            </div>
          </Match>
        </Switch>
      </Loading>
    </div>
  )
}
