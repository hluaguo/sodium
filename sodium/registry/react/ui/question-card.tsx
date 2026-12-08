"use client"
import { useState } from "react"
import { Button } from "./button"
import { Input } from "./input"
import { Radio, RadioGroup } from "./radio"
import { StatusGlyph } from "./status-glyph"
import "./question-card.css"

export type QuestionOption = { value: string; label: string; description?: string }
const OTHER = "__other"

export type QuestionCardProps = {
  /** What the agent needs to know before it continues. */
  question: string
  options: QuestionOption[]
  /** Offer a free-text answer as the last option. */
  allowOther?: boolean
  defaultValue?: string
  /** Receives the chosen option's value, or the typed text for "Other". */
  onAnswer?: (answer: string) => void
}

/**
 * An agent pauses to ask. The person picks an option (or writes their own),
 * and the card keeps their answer in place as a record of the decision.
 */
export function QuestionCard(props: QuestionCardProps) {
  const [choice, setChoice] = useState<string | null>(props.defaultValue ?? null)
  const [other, setOther] = useState("")
  const [answered, setAnswered] = useState(false)
  const ready = choice === OTHER ? !!other.trim() : !!choice
  const submit = () => {
    if (!ready) return
    setAnswered(true)
    props.onAnswer?.(choice === OTHER ? other.trim() : choice!)
  }
  return (
    <section data-slot="question-card" data-answered={answered ? "" : undefined} aria-label={props.question}>
      <div data-sd-question-head="">
        <span data-sd-question-icon="" aria-hidden="true">
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="8" cy="8" r="6.25" />
            <path d="M6.25 6.25a1.75 1.75 0 1 1 2.5 1.6c-.5.25-.75.6-.75 1.15M8 11.25h.01" />
          </svg>
        </span>
        <strong>{props.question}</strong>
      </div>
      <RadioGroup
        aria-label={props.question}
        value={choice}
        disabled={answered}
        onValueChange={(value) => setChoice(value as string | null)}
      >
        {props.options.map((option) => (
          <label key={option.value} data-sd-question-option="">
            <Radio value={option.value} />
            <span>
              <span>{option.label}</span>
              {option.description ? <small>{option.description}</small> : null}
            </span>
          </label>
        ))}
        {props.allowOther ? (
          <label data-sd-question-option="">
            <Radio value={OTHER} />
            <span>
              <span>Other</span>
            </span>
          </label>
        ) : null}
      </RadioGroup>
      {props.allowOther && choice === OTHER ? (
        <div data-sd-question-other="">
          <Input
            aria-label="Your answer"
            placeholder="Type your answer"
            value={other}
            readOnly={answered}
            onValueChange={(value) => setOther(value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) submit()
            }}
          />
        </div>
      ) : null}
      <div data-sd-question-footer="">
        {answered ? (
          <span data-sd-question-receipt="" role="status">
            <StatusGlyph status="complete" />
            Answered
          </span>
        ) : (
          <Button size="sm" aria-label="Send answer" disabled={!ready} onClick={submit}>
            Answer
          </Button>
        )}
      </div>
    </section>
  )
}
