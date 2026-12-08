"use client"
import { useState } from "react"
import { Toggle } from "./toggle"
import { Button } from "./button"
import { Popover, PopoverTrigger, PopoverContent } from "./popover"
import "./reaction-bar.css"

export type Reaction = { id: string; label: string; glyph: string; count: number; selected?: boolean }
export type ReactionBarProps = {
  reactions: Reaction[]
  presets?: Omit<Reaction, "count" | "selected">[]
  onReactionsChange: (reactions: Reaction[]) => void
  label?: string
}

export function ReactionBar(props: ReactionBarProps) {
  const [open, setOpen] = useState(false)
  const toggle = (id: string, selected: boolean) =>
    props.onReactionsChange(
      props.reactions.map((reaction) =>
        reaction.id === id
          ? { ...reaction, selected, count: Math.max(0, reaction.count + (selected ? 1 : -1)) }
          : reaction,
      ),
    )
  const available = (props.presets ?? []).filter(
    (preset) => !props.reactions.some((reaction) => reaction.id === preset.id),
  )
  return (
    <div data-slot="reaction-bar" role="group" aria-label={props.label ?? "Reactions"}>
      {props.reactions.map((reaction) => (
        <Toggle
          key={reaction.id}
          variant="outline"
          size="sm"
          aria-label={reaction.label}
          aria-description={`${reaction.count} reactions`}
          pressed={!!reaction.selected}
          onPressedChange={(selected) => toggle(reaction.id, selected)}
        >
          <span data-sd-reaction-content="">
            <span aria-hidden="true">{reaction.glyph}</span>
            <span data-sd-reaction-count="">{reaction.count}</span>
          </span>
        </Toggle>
      ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger variant="ghost" size="icon" disabled={!available.length} aria-label="Add reaction">
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M8 3v10M3 8h10" />
          </svg>
        </PopoverTrigger>
        <PopoverContent aria-label="Choose reaction" data-sd-reaction-tray="">
          {available.map((preset) => (
            <Button
              key={preset.id}
              variant="ghost"
              size="sm"
              onClick={() => {
                props.onReactionsChange([...props.reactions, { ...preset, count: 1, selected: true }])
                setOpen(false)
              }}
            >
              <span aria-hidden="true">{preset.glyph}</span>
              {preset.label}
            </Button>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  )
}
