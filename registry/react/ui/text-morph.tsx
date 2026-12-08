"use client"
import { useRef, useState } from "react"
import { createParts } from "@ui-sdk/react/primitive"
import { Button } from "./button"
import { morphCharacters, prepareMorphExit, textMorphPrimitive } from "@/lib/sodium-text-morph"
import { flipKeyed } from "@/lib/sodium-flip"
import "./text-morph.css"

const { Root } = createParts(textMorphPrimitive, { root: "div" })
export type TextMorphProps = { phrases: readonly string[]; label?: string }

export function TextMorph(props: TextMorphProps) {
  const [index, setIndex] = useState(0)
  const text = props.phrases[index] ?? ""
  const chars = morphCharacters(text)
  const stage = useRef<HTMLSpanElement>(null)
  const select = (next: number) => {
    if (next === index) return
    prepareMorphExit(stage.current, props.phrases[next] ?? "")
    flipKeyed(stage.current, "[data-sd-morph-char]", "data-sd-morph-char", () => {
      setIndex(next)
      return true
    })
  }

  return (
    <Root role="group" aria-label={props.label ?? "Text morph"} value={text} data-sodium-block="">
      <header data-sd-text-morph-header="">
        <div data-sd-text-morph-title="">
          <strong>{props.label ?? "Text morph"}</strong>
          <span data-sd-text-morph-index="" aria-hidden="true">
            {String(props.phrases.length ? (index % props.phrases.length) + 1 : 0).padStart(2, "0")} /{" "}
            {String(props.phrases.length).padStart(2, "0")}
          </span>
        </div>
      </header>
      <div data-sd-text-morph-stage="">
        <span data-sd-text-morph-readable="" aria-live="polite" aria-atomic="true">
          {text}
        </span>
        <span ref={stage} data-sd-text-morph-visual="" aria-hidden="true">
          {chars.map((char) => (
            <span key={char.key} data-sd-morph-char={char.key}>
              {char.text}
            </span>
          ))}
        </span>
        <span data-sd-morph-exits="" aria-hidden="true" />
      </div>
      <div data-sd-text-morph-actions="" role="group" aria-label="Morph phrase">
        {props.phrases.map((phrase, i) => (
          <Button
            key={i}
            variant={i === index ? "secondary" : "ghost"}
            size="sm"
            aria-pressed={i === index ? "true" : "false"}
            onClick={() => select(i)}
          >
            {phrase}
          </Button>
        ))}
      </div>
    </Root>
  )
}
