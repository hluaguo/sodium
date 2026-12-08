"use client"
import { Button } from "./button"
import "./suggestions.css"

export type SuggestionsProps = {
  items: string[]
  /** Accessible name. Defaults to "Suggestions". */
  label?: string
  onSelect?: (text: string) => void
}

/** Follow-up prompts that arrive one after another and send with one press. */
export function Suggestions(props: SuggestionsProps) {
  return (
    <div data-slot="suggestions" role="group" aria-label={props.label ?? "Suggestions"}>
      {props.items.map((item) => (
        <Button key={item} variant="outline" onClick={() => props.onSelect?.(item)}>
          <span>{item}</span>
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5.5 10.5 10.5 5.5M6.5 5.5h4v4" />
          </svg>
        </Button>
      ))}
    </div>
  )
}
