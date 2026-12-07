"use client"
import { Fragment, useState, type CSSProperties } from "react"
import { createParts } from "@ui-sdk/react/primitive"
import { Button } from "./button"
import { revealUnits, revealLinesPrimitive, type RevealCadence, type RevealMode } from "@/lib/sodium-reveal-lines"
import "./reveal-lines.css"

const { Root } = createParts(revealLinesPrimitive, { root: "div" })
export type RevealLinesProps = { phrases: readonly string[]; label?: string; defaultMode?: RevealMode; defaultCadence?: RevealCadence }
export type { RevealMode, RevealCadence }

export function RevealLines(props: RevealLinesProps) {
  const [selection, setSelection] = useState({ index: 0, cycle: 0, outgoing: null as string | null })
  const [mode, setMode] = useState<RevealMode>(props.defaultMode ?? "lines")
  const [cadence, setCadence] = useState<RevealCadence>(props.defaultCadence ?? "measured")
  const text = props.phrases[selection.index % Math.max(1, props.phrases.length)] ?? ""
  const replay = () => setSelection(previous => ({ ...previous, cycle: previous.cycle + 1, outgoing: null }))
  const next = () => setSelection(previous => ({
    index: (previous.index + 1) % Math.max(1, props.phrases.length),
    cycle: previous.cycle + 1,
    outgoing: text,
  }))
  return (
    <Root role="group" aria-label={props.label ?? "Reveal lines"} value={text} data-sodium-block="" data-mode={mode} data-cadence={cadence}>
      <header data-sd-reveal-lines-header="">
        <div data-sd-reveal-lines-title="">
          <strong>{props.label ?? "Reveal lines"}</strong>
          <span data-sd-reveal-lines-index="" aria-hidden="true">{String(props.phrases.length ? (selection.index % props.phrases.length) + 1 : 0).padStart(2, "0")} / {String(props.phrases.length).padStart(2, "0")}</span>
        </div>
        <div data-sd-reveal-lines-actions="">
          <Button variant="ghost" size="sm" onClick={replay}>Replay</Button>
          <Button variant="outline" size="sm" disabled={props.phrases.length < 2} onClick={next}>Switch passage</Button>
        </div>
      </header>
      <div data-sd-reveal-lines-stage="">
        <span data-sd-reveal-lines-readable="" aria-live="polite" aria-atomic="true">{text}</span>
        <span key={selection.cycle} data-sd-reveal-lines-frame="" aria-hidden="true" data-cycle={selection.cycle} data-change={selection.outgoing !== null && selection.outgoing !== text ? "" : undefined}>
          <span data-sd-reveal-lines-previous="">
            {revealUnits(selection.outgoing ?? "", mode).map((line, lineIndex) =>
              <span key={lineIndex} data-sd-reveal-line="">{line.units.map(unit => unit.text).join(" ")}</span>
            )}
          </span>
          <span data-sd-reveal-lines-visual="">
            {revealUnits(text, mode).map((line, lineIndex) =>
              <span key={lineIndex} data-sd-reveal-line="">
                {line.units.map((unit, index) => <Fragment key={unit.index}>
                  {index > 0 ? " " : ""}
                  <span data-sd-reveal-mask=""><span data-sd-reveal-unit="" style={{ "--sd-line-index": unit.index } as CSSProperties}>{unit.text}</span></span>
                </Fragment>)}
              </span>
            )}
          </span>
        </span>
      </div>
      <div data-sd-reveal-lines-options="">
        <div role="group" aria-label="Reveal mode">
          <Button size="sm" variant={mode === "lines" ? "secondary" : "ghost"} aria-pressed={mode === "lines" ? "true" : "false"} onClick={() => { setMode("lines"); replay() }}>Lines</Button>
          <Button size="sm" variant={mode === "words" ? "secondary" : "ghost"} aria-pressed={mode === "words" ? "true" : "false"} onClick={() => { setMode("words"); replay() }}>Words</Button>
        </div>
        <div role="group" aria-label="Reveal cadence">
          <Button size="sm" variant={cadence === "tight" ? "secondary" : "ghost"} aria-pressed={cadence === "tight" ? "true" : "false"} onClick={() => { setCadence("tight"); replay() }}>Tight</Button>
          <Button size="sm" variant={cadence === "measured" ? "secondary" : "ghost"} aria-pressed={cadence === "measured" ? "true" : "false"} onClick={() => { setCadence("measured"); replay() }}>Measured</Button>
        </div>
      </div>
    </Root>
  )
}
