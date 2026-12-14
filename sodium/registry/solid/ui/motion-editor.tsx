import { createSignal, createMemo, createEffect, createUniqueId, Show } from "solid-js"
import { bezierCss } from "@/lib/sodium-cubic-bezier"
import { motionTiming, importEasing, type MotionTiming, type MotionEditorProps } from "@/lib/sodium-motion-editor"
import { Button } from "./button"
import { CopyButton } from "./copy-button"
import { EasingEditor } from "./easing-editor"
import { Input } from "./input"
import { Slider } from "./slider"
import "./motion-editor.css"

export type { MotionEditorProps, MotionTiming }

export function MotionEditor(props: MotionEditorProps = {}) {
  const [local, setLocal] = createSignal(() => motionTiming(props.defaultValue))
  const [draft, setDraft] = createSignal<string | null>(null)
  const warningId = createUniqueId()
  let field: HTMLInputElement | undefined
  const timing = createMemo(() => (props.value ? motionTiming(props.value) : local()))
  const value = createMemo(() => bezierCss(timing().curve))
  const parsed = createMemo(() => (draft() === null ? undefined : importEasing(draft()!)))
  createEffect(value, () => {
    setDraft(null)
  })
  const change = (patch: Partial<MotionTiming>) => {
    const next = motionTiming({ ...timing(), ...patch })
    if (props.value === undefined) setLocal(next)
    if (patch.curve) setDraft(null)
    props.onValueChange?.(next)
  }
  const applyInput = () => {
    const curve = parsed()
    if (!curve) return
    field?.focus({ preventScroll: true })
    change({ curve })
  }

  return (
    <section data-slot="motion-editor" aria-label={props.label ?? "Motion settings"}>
      <div data-sd-motion-editor-duration="">
        <span>Duration</span>
        <span>{timing().duration} ms</span>
        <Slider
          aria-label="Motion duration"
          thumbLabels={["Motion duration"]}
          value={timing().duration}
          step={10}
          largeStep={100}
          min={50}
          max={2000}
          format={(ms) => ms + " ms"}
          onValueChange={(value) => change({ duration: Number(value) })}
        />
      </div>
      <EasingEditor
        label="Curve"
        value={timing().curve}
        showValue={false}
        time={props.time}
        onValueChange={(curve) => change({ curve })}
      />
      <div data-sd-motion-editor-input="">
        <Input
          aria-label="CSS easing function"
          ref={field}
          aria-describedby={draft() !== null && !parsed() ? warningId : undefined}
          value={draft() ?? value()}
          onValueChange={setDraft}
          aria-invalid={draft() !== null && !parsed() ? "true" : undefined}
          onKeyDown={(event) => {
            if (event.isComposing) return
            if (event.key === "Enter") {
              event.preventDefault()
              applyInput()
            }
            if (event.key === "Escape") {
              event.preventDefault()
              setDraft(null)
            }
          }}
        />
        <Show when={draft() !== null} fallback={<CopyButton label="Copy easing" text={value()} size="icon" />}>
          <Button size="sm" onClick={applyInput} disabled={!parsed()}>
            Apply
          </Button>
        </Show>
      </div>
      <Show when={draft() !== null && !parsed()}>
        <div id={warningId} data-sd-motion-editor-warning="" role="alert">
          Use a CSS easing keyword or cubic-bezier with X from 0 to 1 and Y from −0.5 to 1.5.
        </div>
      </Show>
    </section>
  )
}
