import { createMemo, createSignal, For } from "solid-js"
import { createParts } from "@ui-sdk/solid/primitive"
import { Button } from "./button"
import { revealUnits, revealLinesPrimitive, type RevealCadence, type RevealMode } from "@/lib/sodium-reveal-lines"
import "./reveal-lines.css"

const { Root } = createParts(revealLinesPrimitive, { root: "div" })
export type RevealLinesProps = { phrases: readonly string[]; label?: string; defaultMode?: RevealMode; defaultCadence?: RevealCadence }
export type { RevealMode, RevealCadence }

export function RevealLines(props: RevealLinesProps) {
  const [selection, setSelection] = createSignal({ index: 0, cycle: 0 })
  const [mode, setMode] = createSignal<RevealMode>(() => props.defaultMode ?? "lines")
  const [cadence, setCadence] = createSignal<RevealCadence>(() => props.defaultCadence ?? "measured")
  const text = createMemo(() => props.phrases[selection().index % Math.max(1, props.phrases.length)] ?? "")
  const replay = () => setSelection(previous => ({ ...previous, cycle: previous.cycle + 1 }))
  const next = () => setSelection(previous => ({
    index: (previous.index + 1) % Math.max(1, props.phrases.length),
    cycle: previous.cycle + 1,
  }))
  return (
    <Root role="group" aria-label={props.label ?? "Reveal lines"} value={text()} data-sodium-block="" data-mode={mode()} data-cadence={cadence()}>
      <header data-sd-reveal-lines-header="">
        <strong>{props.label ?? "Reveal lines"}</strong>
        <div data-sd-reveal-lines-actions="">
          <Button variant="ghost" size="sm" onClick={replay}>Replay</Button>
          <Button variant="outline" size="sm" disabled={props.phrases.length < 2} onClick={next}>Switch passage</Button>
        </div>
      </header>
      <div data-sd-reveal-lines-options="">
        <div role="group" aria-label="Reveal mode">
          <Button size="sm" variant={mode() === "lines" ? "secondary" : "ghost"} aria-pressed={mode() === "lines" ? "true" : "false"} onClick={() => { setMode("lines"); replay() }}>Lines</Button>
          <Button size="sm" variant={mode() === "words" ? "secondary" : "ghost"} aria-pressed={mode() === "words" ? "true" : "false"} onClick={() => { setMode("words"); replay() }}>Words</Button>
        </div>
        <div role="group" aria-label="Reveal cadence">
          <Button size="sm" variant={cadence() === "tight" ? "secondary" : "ghost"} aria-pressed={cadence() === "tight" ? "true" : "false"} onClick={() => { setCadence("tight"); replay() }}>Tight</Button>
          <Button size="sm" variant={cadence() === "measured" ? "secondary" : "ghost"} aria-pressed={cadence() === "measured" ? "true" : "false"} onClick={() => { setCadence("measured"); replay() }}>Measured</Button>
        </div>
      </div>
      <div data-sd-reveal-lines-stage="">
        <span data-sd-reveal-lines-readable="" aria-live="polite" aria-atomic="true">{text()}</span>
        <For each={[selection().cycle]}>{cycle =>
          <span data-sd-reveal-lines-visual="" aria-hidden="true" data-cycle={cycle}>
            <For each={revealUnits(text(), mode())}>{line =>
              <span data-sd-reveal-line="">
                <For each={line.units}>{(unit, index) => <>
                  {index() > 0 ? " " : ""}
                  <span data-sd-reveal-mask=""><span data-sd-reveal-unit="" style={{ "--sd-line-index": unit.index }}>{unit.text}</span></span>
                </>}</For>
              </span>
            }</For>
          </span>
        }</For>
      </div>
    </Root>
  )
}
