"use client"
import { useState, type CSSProperties } from "react"
import { createParts } from "@ui-sdk/react/primitive"
import { Button } from "./button"
import { scrambleCharacters, textScramblePrimitive } from "@/lib/sodium-text-scramble"
import "./text-scramble.css"

const { Root } = createParts(textScramblePrimitive, { root: "div" })
export type TextScrambleProps = { phrases: readonly string[]; label?: string; nextLabel?: string }

export function TextScramble(props: TextScrambleProps) {
  const [selection, setSelection] = useState({ index: 0, cycle: 0 })
  const text = props.phrases[selection.index % Math.max(1, props.phrases.length)] ?? ""
  const replay = () => setSelection((previous) => ({ ...previous, cycle: previous.cycle + 1 }))
  const next = () =>
    setSelection((previous) => ({
      index: (previous.index + 1) % Math.max(1, props.phrases.length),
      cycle: previous.cycle + 1,
    }))
  return (
    <Root role="group" aria-label={props.label ?? "Text scramble"} value={text} data-sodium-block="">
      <header data-sd-text-scramble-header="">
        <div data-sd-text-scramble-title="">
          <strong>{props.label ?? "Text scramble"}</strong>
          <span data-sd-text-scramble-index="" aria-hidden="true">
            {String(props.phrases.length ? (selection.index % props.phrases.length) + 1 : 0).padStart(2, "0")} /{" "}
            {String(props.phrases.length).padStart(2, "0")}
          </span>
        </div>
        <div data-sd-text-scramble-actions="">
          <Button variant="ghost" size="sm" onClick={replay}>
            Replay
          </Button>
          <Button variant="outline" size="sm" disabled={props.phrases.length < 2} onClick={next}>
            {props.nextLabel ?? "Next phrase"}
          </Button>
        </div>
      </header>
      <div data-sd-text-scramble-stage="">
        <span data-sd-text-scramble-readable="" aria-live="polite" aria-atomic="true">
          {text}
        </span>
        <span key={selection.cycle} data-sd-text-scramble-visual="" aria-hidden="true" data-cycle={selection.cycle}>
          {scrambleCharacters(text).map((char, index) => (
            <span key={index} data-sd-scramble-cell="" style={{ "--sd-char-index": index } as CSSProperties}>
              <span data-sd-scramble-track="">
                {char.frames.map((frame, i) => (
                  <span key={i}>{frame}</span>
                ))}
              </span>
              <span data-sd-scramble-static="">{char.text}</span>
            </span>
          ))}
        </span>
      </div>
    </Root>
  )
}
