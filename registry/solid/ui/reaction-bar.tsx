import { createSignal, For } from "solid-js"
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
  const [open, setOpen] = createSignal(false)
  const toggle = (id: string, selected: boolean) =>
    props.onReactionsChange(
      props.reactions.map((reaction) =>
        reaction.id === id
          ? { ...reaction, selected, count: Math.max(0, reaction.count + (selected ? 1 : -1)) }
          : reaction,
      ),
    )
  const available = () =>
    (props.presets ?? []).filter((preset) => !props.reactions.some((reaction) => reaction.id === preset.id))
  const reaction = (id: string) => props.reactions.find((entry) => entry.id === id)!
  return (
    <div data-slot="reaction-bar" role="group" aria-label={props.label ?? "Reactions"}>
      <For each={props.reactions.map((entry) => entry.id)}>
        {(id) => (
          <Toggle
            variant="outline"
            size="sm"
            aria-label={reaction(id).label}
            aria-description={`${reaction(id).count} reactions`}
            pressed={!!reaction(id).selected}
            onPressedChange={(selected) => toggle(id, selected)}
          >
            <span data-sd-reaction-content="">
              <span aria-hidden="true">{reaction(id).glyph}</span>
              <span data-sd-reaction-count="">{reaction(id).count}</span>
            </span>
          </Toggle>
        )}
      </For>
      <Popover open={open()} onOpenChange={setOpen}>
        <PopoverTrigger variant="ghost" size="icon" disabled={!available().length} aria-label="Add reaction">
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M8 3v10M3 8h10" />
          </svg>
        </PopoverTrigger>
        <PopoverContent aria-label="Choose reaction" data-sd-reaction-tray="">
          <For each={available()}>
            {(preset) => (
              <Button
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
            )}
          </For>
        </PopoverContent>
      </Popover>
    </div>
  )
}
