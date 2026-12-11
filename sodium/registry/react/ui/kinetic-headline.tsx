"use client"
import { Fragment, useMemo, useState, type CSSProperties } from "react"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { buttonAttrs } from "./button"
import {
  formatKineticCounter,
  kineticEffects,
  kineticHeadlinePrimitive,
  splitKineticPhrase,
  type KineticChangeReason,
  type KineticEffect,
  type KineticLine,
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

function Lines(props: { lines: KineticLine[]; cycle?: number }) {
  return props.lines.map((line, lineIndex) => (
    <span key={`${props.cycle ?? "s"}-${lineIndex}`} data-sd-kinetic-line="">
      {line.units.map((unit, i) => (
        <Fragment key={`${props.cycle ?? "s"}-${unit.index}`}>
          {i > 0 ? " " : ""}
          <span data-sd-kinetic-mask="">
            <span data-sd-kinetic-unit="" style={{ "--sd-kinetic-index": unit.index } as CSSProperties}>
              {unit.text}
            </span>
          </span>
        </Fragment>
      ))}
    </span>
  ))
}

export function KineticHeadline(props: KineticHeadlineProps) {
  const [internalEffect, setInternalEffect] = useState<KineticEffect | undefined>(undefined)
  const effect: KineticEffect = props.effect ?? internalEffect ?? props.defaultEffect ?? "rise"
  const split: KineticSplit = props.split ?? "word"
  const Heading = props.as ?? "h2"
  const sizers = useMemo(
    () => props.phrases.map((phrase) => splitKineticPhrase(phrase.text, split)),
    [props.phrases, split],
  )

  const handleEffect = (next: KineticEffect, details: ChangeDetails<"select">) => {
    if (props.effect === undefined) setInternalEffect(next)
    props.onEffectChange?.(next, details)
  }

  return (
    <Root
      role="group"
      aria-label={props.label ?? "Headline"}
      data-slot="kinetic-headline"
      data-sodium-block=""
      data-split={split}
      data-align={props.align ?? "start"}
      phrases={props.phrases}
      value={props.value}
      defaultValue={props.defaultValue}
      onValueChange={props.onValueChange}
      effect={effect}
      onEffectChange={handleEffect}
      loop={props.loop}
      interval={props.interval}
      reveal={props.reveal}
    >
      {(state) => {
        const layers = [...(state.outgoing ? [state.outgoing] : []), { shown: state.shown, cycle: state.cycle }]
        return (
          <>
            <Heading data-sd-kinetic-heading="">
              {props.lead ? (
                <>
                  <span data-sd-kinetic-lead="">{props.lead}</span>{" "}
                </>
              ) : null}
              <span data-sd-kinetic-stage="">
                {sizers.map((phraseLines, index) => (
                  <span key={props.phrases[index]?.id ?? index} data-sd-kinetic-sizer="" aria-hidden="true">
                    <Lines lines={phraseLines} />
                  </span>
                ))}
                {layers.map((layer) => {
                  const outgoing = layer.cycle !== state.cycle
                  const lines = splitKineticPhrase(
                    props.phrases.find((entry) => entry.id === layer.shown)?.text ?? "",
                    split,
                  )
                  return (
                    <span
                      key={layer.cycle}
                      data-sd-kinetic-phrase=""
                      data-phrase-phase={outgoing ? "exit" : state.phase}
                      aria-hidden={outgoing || undefined}
                      aria-live={outgoing || state.playing ? "off" : "polite"}
                      aria-atomic="true"
                    >
                      <Lines lines={lines} cycle={layer.cycle} />
                    </span>
                  )
                })}
              </span>
            </Heading>
            {(props.showControls ?? true) ? (
              <div data-sd-kinetic-controls="">
                <span data-sd-kinetic-counter="">{formatKineticCounter(state.index, state.count)}</span>
                <div data-sd-kinetic-actions="">
                  {props.showEffectControl ? (
                    <div role="group" aria-label="Motion" data-sd-kinetic-effects="">
                      <span data-sd-kinetic-indicator="" aria-hidden="true" />
                      {kineticEffects.map((name) => (
                        <EffectChoice key={name} value={name} data-sd-kinetic-effect="">
                          {effectNames[name]}
                        </EffectChoice>
                      ))}
                    </div>
                  ) : null}
                  {(props.interval ?? 0) > 0 && props.phrases.length > 1 ? (
                    <PlayToggle {...buttonAttrs("ghost", "icon")} aria-label="Autoplay">
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        {state.playing ? (
                          <path d="M5.75 3.75v8.5M10.25 3.75v8.5" />
                        ) : (
                          <path d="M5.5 3.75v8.5L12 8 5.5 3.75Z" />
                        )}
                      </svg>
                    </PlayToggle>
                  ) : null}
                  <Previous {...buttonAttrs("outline", "icon")} aria-label="Previous phrase">
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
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
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M6 3.5 10.5 8 6 12.5" />
                    </svg>
                  </Next>
                </div>
              </div>
            ) : null}
          </>
        )
      }}
    </Root>
  )
}
