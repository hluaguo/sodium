import { createMemo, createSignal, For, Show } from "solid-js"
import { bezierCss, type BezierCurve } from "@/lib/sodium-cubic-bezier"
import {
  changeCoordinate,
  coordinates,
  dragHandle,
  editorCurve,
  editorMarker,
  editorPlot,
  editorPoint,
  type EasingEditorProps,
} from "@/lib/sodium-easing-editor"
import { NumberInput, NumberInputControl, NumberInputGroup, NumberInputScrubArea } from "./number-input"
import "./easing-editor.css"

export type { BezierCurve, EasingEditorProps }

export function EasingEditor(props: EasingEditorProps) {
  const [local, setLocal] = createSignal(() => props.defaultValue)
  const curve = createMemo(() => editorCurve(props.value ?? local()))
  const plot = createMemo(() => editorPlot(curve()))
  const change = (next: BezierCurve) => {
    if (props.disabled) return
    if (props.value === undefined) setLocal(next)
    props.onValueChange?.(next)
  }
  return (
    <div
      data-slot="easing-editor"
      aria-label={props.label}
      role="group"
      dir="ltr"
      data-disabled={props.disabled ? "" : undefined}
    >
      <div data-slot="easing-editor-graph" aria-hidden="true">
        <div data-sd-bezier-plane="">
          <svg viewBox="0 -50 100 200" preserveAspectRatio="none" fill="none" stroke="currentColor">
            <path
              data-sd-bezier-grid=""
              d="M25 -50V150 M50 -50V150 M75 -50V150 M0 -25H100 M0 25H100 M0 50H100 M0 75H100 M0 125H100"
            />
            <path data-sd-bezier-bounds="" d="M0 -50V150 M100 -50V150 M0 0H100 M0 100H100" />
            <path data-sd-bezier-diagonal="" d="M0 100L100 0" />
            <path data-sd-bezier-lines="" d={plot().handles} />
            <path data-sd-bezier-path="" d={plot().path} />
          </svg>
          <span data-sd-bezier-anchor="" style={editorPoint(0, 0)} />
          <span data-sd-bezier-anchor="" style={editorPoint(1, 1)} />
          <Show when={Number.isFinite(props.time)}>
            <span data-sd-bezier-marker="" style={editorMarker(curve(), props.time!)} />
          </Show>
          <For each={[0, 2] as const}>
            {(i) => (
              <span
                data-sd-bezier-handle=""
                data-index={i}
                style={editorPoint(curve()[i], curve()[i + 1])}
                onPointerDown={(event) => {
                  if (!props.disabled) dragHandle(event, i, curve(), change, props.onValueCommit)
                }}
              />
            )}
          </For>
        </div>
      </div>
      <div data-sd-bezier-inputs="">
        <For each={[0, 1, 2, 3] as const}>
          {(i) => (
            <NumberInput
              value={curve()[i]}
              min={i % 2 ? -0.5 : 0}
              max={i % 2 ? 1.5 : 1}
              disabled={props.disabled}
              step={0.01}
              largeStep={0.1}
              smallStep={0.01}
              locale="en-US"
              format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
              onValueChange={(value) => {
                if (value !== null) change(changeCoordinate(curve(), i, value))
              }}
              onValueCommit={(value) => {
                if (value !== null) props.onValueCommit?.(changeCoordinate(curve(), i, value))
              }}
            >
              <NumberInputScrubArea pixelsPerStep={2}>{coordinates[i]}</NumberInputScrubArea>
              <NumberInputGroup>
                <NumberInputControl aria-label={props.label + " " + coordinates[i]} />
              </NumberInputGroup>
            </NumberInput>
          )}
        </For>
      </div>
      <Show when={props.showValue !== false}>
        <code data-slot="easing-editor-value">{bezierCss(curve())}</code>
      </Show>
    </div>
  )
}
