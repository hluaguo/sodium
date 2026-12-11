import type { JSX } from "@solidjs/web"
import { Dynamic } from "@solidjs/web"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/solid/primitive"
import { createMemo, createSignal, For, Show } from "solid-js"
import { buttonAttrs } from "./button"
import {
  formatKineticCounter,
  kineticEffects,
  kineticHeadlinePrimitive,
  splitKineticPhrase,
  type KineticChangeReason,
  type KineticDirection,
  type KineticEffect,
  type KineticLine,
  type KineticPhase,
  type KineticPhrase,
  type KineticSplit,
} from "@/lib/sodium-kinetic-headline"
import "./kinetic-headline.css"

export type { KineticChangeReason, KineticEffect, KineticPhrase, KineticSplit }

const { Root, Previous, Next, PlayToggle, EffectChoice } = createParts(kineticHeadlinePrimitive, {
  root: "div",
  previous: "button",
  next: "button",
  playToggle: "button",
  effectChoice: "button",
})

const effectNames: Record<KineticEffect, string> = { rise: "Rise", flip: "Flip", fade: "Fade" }

export type KineticHeadlineProps = {
  phrases: KineticPhrase[]
  lead?: string
  as?: "h1" | "h2" | "h3" | "p"
  label?: string
  value?: string
  defaultValue?: string
  onValueChange?: (id: string, details: ChangeDetails<KineticChangeReason>) => void
  effect?: KineticEffect
  defaultEffect?: KineticEffect
  onEffectChange?: (effect: KineticEffect, details: ChangeDetails<"select">) => void
  split?: KineticSplit
  loop?: boolean
  interval?: number
  reveal?: boolean
  showControls?: boolean
  showEffectControl?: boolean
  align?: "start" | "center"
}

type BodyState = {
  shown: string
  cycle: number
  outgoing?: { shown: string; cycle: number }
  phase: KineticPhase
  direction: KineticDirection
  effect: KineticEffect
  playing: boolean
  index: number
  count: number
}

function Lines(props: { lines: KineticLine[] }) {
  return (
    <For each={props.lines}>
      {(line) => (
        <span data-sd-kinetic-line="">
          <For each={line.units}>
            {(unit, i) => (
              <>
                {i() > 0 ? " " : ""}
                <span data-sd-kinetic-mask="">
                  <span data-sd-kinetic-unit="" style={{ "--sd-kinetic-index": unit.index }}>
                    {unit.text}
                  </span>
                </span>
              </>
            )}
          </For>
        </span>
      )}
    </For>
  )
}

export function KineticHeadline(props: KineticHeadlineProps) {
  const [internalEffect, setInternalEffect] = createSignal<KineticEffect | undefined>(undefined)
  const effect = createMemo<KineticEffect>(() => props.effect ?? internalEffect() ?? props.defaultEffect ?? "rise")
  const split = createMemo<KineticSplit>(() => props.split ?? "word")
  const sizers = createMemo(() => props.phrases.map((phrase) => splitKineticPhrase(phrase.text, split())))

  const handleEffect = (next: KineticEffect, details: ChangeDetails<"select">) => {
    if (props.effect === undefined) setInternalEffect(next)
    props.onEffectChange?.(next, details)
  }

  function Body(body: { state: BodyState }): JSX.Element {
    const layers = createMemo(() =>
      body.state.outgoing ? [body.state.outgoing.cycle, body.state.cycle] : [body.state.cycle],
    )
    return (
      <>
        <Dynamic component={props.as ?? "h2"} data-sd-kinetic-heading="">
          <Show when={props.lead}>
            <span data-sd-kinetic-lead="">{props.lead}</span>{" "}
          </Show>
          <span data-sd-kinetic-stage="">
            <For each={sizers()}>
              {(phraseLines) => (
                <span data-sd-kinetic-sizer="" aria-hidden="true">
                  <Lines lines={phraseLines} />
                </span>
              )}
            </For>
            <For each={layers()}>
              {(cycle) => {
                const outgoing = () => cycle !== body.state.cycle
                const id = createMemo(() => (outgoing() ? body.state.outgoing?.shown : body.state.shown))
                const lines = createMemo(() =>
                  splitKineticPhrase(props.phrases.find((entry) => entry.id === id())?.text ?? "", split()),
                )
                return (
                  <span
                    data-sd-kinetic-phrase=""
                    data-phrase-phase={outgoing() ? "exit" : body.state.phase}
                    aria-hidden={outgoing() ? "true" : undefined}
                    aria-live={outgoing() || body.state.playing ? "off" : "polite"}
                    aria-atomic="true"
                  >
                    <Lines lines={lines()} />
                  </span>
                )
              }}
            </For>
          </span>
        </Dynamic>
        <Show when={props.showControls ?? true}>
          <div data-sd-kinetic-controls="">
            <span data-sd-kinetic-counter="">{formatKineticCounter(body.state.index, body.state.count)}</span>
            <div data-sd-kinetic-actions="">
              <Show when={props.showEffectControl}>
                <div role="group" aria-label="Motion" data-sd-kinetic-effects="">
                  <span data-sd-kinetic-indicator="" aria-hidden="true" />
                  <For each={kineticEffects}>
                    {(name) => (
                      <EffectChoice value={name} data-sd-kinetic-effect="">
                        {effectNames[name]}
                      </EffectChoice>
                    )}
                  </For>
                </div>
              </Show>
              <Show when={(props.interval ?? 0) > 0 && props.phrases.length > 1}>
                <PlayToggle {...buttonAttrs("ghost", "icon")} aria-label="Autoplay">
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <Show when={body.state.playing} fallback={<path d="M5.5 3.75v8.5L12 8 5.5 3.75Z" />}>
                      <path d="M5.75 3.75v8.5M10.25 3.75v8.5" />
                    </Show>
                  </svg>
                </PlayToggle>
              </Show>
              <Previous {...buttonAttrs("outline", "icon")} aria-label="Previous phrase">
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M10 3.5 5.5 8 10 12.5" />
                </svg>
              </Previous>
              <Next {...buttonAttrs("outline", "icon")} aria-label="Next phrase">
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 3.5 10.5 8 6 12.5" />
                </svg>
              </Next>
            </div>
          </div>
        </Show>
      </>
    )
  }

  return (
    <Root
      role="group"
      aria-label={props.label ?? "Headline"}
      data-slot="kinetic-headline"
      data-sodium-block=""
      data-split={split()}
      data-align={props.align ?? "start"}
      phrases={props.phrases}
      value={props.value}
      defaultValue={props.defaultValue}
      onValueChange={props.onValueChange}
      effect={effect()}
      onEffectChange={handleEffect}
      loop={props.loop}
      interval={props.interval}
      reveal={props.reveal}
    >
      {(state) => <Body state={state} />}
    </Root>
  )
}
