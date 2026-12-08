import { createMemo, createSignal, For } from "solid-js"
import { createParts } from "@ui-sdk/solid/primitive"
import { Button } from "./button"
import { morphCharacters, prepareMorphExit, textMorphPrimitive } from "@/lib/sodium-text-morph"
import { flipKeyed } from "@/lib/sodium-flip"
import "./text-morph.css"

const { Root } = createParts(textMorphPrimitive, { root: "div" })
export type TextMorphProps = { phrases: readonly string[]; label?: string }

export function TextMorph(props: TextMorphProps) {
  const [index, setIndex] = createSignal(0)
  const text = createMemo(() => props.phrases[index()] ?? "")
  const chars = createMemo(() => morphCharacters(text()))
  const keys = createMemo(() => chars().map((char) => char.key))
  let stage: HTMLSpanElement | undefined
  const select = (next: number) => {
    if (next === index()) return
    prepareMorphExit(stage, props.phrases[next] ?? "")
    flipKeyed(stage, "[data-sd-morph-char]", "data-sd-morph-char", () => {
      setIndex(next)
      return true
    })
  }

  return (
    <Root role="group" aria-label={props.label ?? "Text morph"} value={text()} data-sodium-block="">
      <header data-sd-text-morph-header="">
        <div data-sd-text-morph-title="">
          <strong>{props.label ?? "Text morph"}</strong>
          <span data-sd-text-morph-index="" aria-hidden="true">
            {String(props.phrases.length ? (index() % props.phrases.length) + 1 : 0).padStart(2, "0")} /{" "}
            {String(props.phrases.length).padStart(2, "0")}
          </span>
        </div>
      </header>
      <div data-sd-text-morph-stage="">
        <span data-sd-text-morph-readable="" aria-live="polite" aria-atomic="true">
          {text()}
        </span>
        <span ref={stage} data-sd-text-morph-visual="" aria-hidden="true">
          <For each={keys()}>
            {(key) => <span data-sd-morph-char={key}>{chars().find((char) => char.key === key)?.text}</span>}
          </For>
        </span>
        <span data-sd-morph-exits="" aria-hidden="true" />
      </div>
      <div data-sd-text-morph-actions="" role="group" aria-label="Morph phrase">
        <For each={props.phrases}>
          {(phrase, i) => (
            <Button
              variant={i() === index() ? "secondary" : "ghost"}
              size="sm"
              aria-pressed={i() === index() ? "true" : "false"}
              onClick={() => select(i())}
            >
              {phrase}
            </Button>
          )}
        </For>
      </div>
    </Root>
  )
}
