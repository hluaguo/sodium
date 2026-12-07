"use client"
import { useState, type CSSProperties } from "react"
import { createParts } from "@ui-sdk/react/primitive"
import { Button } from "./button"
import { rollingCharacters, rollingTextPrimitive } from "@/lib/sodium-rolling-text"
import "./rolling-text.css"

const { Root } = createParts(rollingTextPrimitive, { root: "div" })
export type RollingTextProps = { phrases: readonly string[]; label?: string }

export function RollingText(props: RollingTextProps) {
  const [selection, setSelection] = useState({ index: 0, cycle: 0 })
  const text = props.phrases[selection.index % Math.max(1, props.phrases.length)] ?? ""
  const replay = () => setSelection(previous => ({ ...previous, cycle: previous.cycle + 1 }))
  const next = () => setSelection(previous => ({
    index: (previous.index + 1) % Math.max(1, props.phrases.length),
    cycle: previous.cycle + 1,
  }))
  return (
    <Root role="group" aria-label={props.label ?? "Rolling text"} value={text} data-sodium-block="">
      <header data-sd-rolling-text-header="">
        <strong>{props.label ?? "Rolling text"}</strong>
        <div data-sd-rolling-text-actions="">
          <Button variant="ghost" size="sm" onClick={replay}>Replay</Button>
          <Button variant="outline" size="sm" disabled={props.phrases.length < 2} onClick={next}>Next phrase</Button>
        </div>
      </header>
      <div data-sd-rolling-text-stage="">
        <span data-sd-rolling-text-readable="" aria-live="polite" aria-atomic="true">{text}</span>
        <span key={selection.cycle} data-sd-rolling-text-visual="" aria-hidden="true" data-cycle={selection.cycle}>
            {rollingCharacters(text).map((char, index) =>
              <span key={index} data-sd-rolling-cell="" style={{ "--sd-char-index": index } as CSSProperties}>
                <span data-sd-rolling-track=""><span>{char}</span><span>{char}</span></span>
              </span>
            )}
          </span>
      </div>
    </Root>
  )
}
