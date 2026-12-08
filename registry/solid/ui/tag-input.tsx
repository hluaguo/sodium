import { createSignal, For } from "solid-js"
import { Button } from "@ui-sdk/solid/button"
import { Input } from "./input"
import { flipKeyed } from "@/lib/sodium-flip"
import "./tag-input.css"

export type TagInputProps = {
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  label?: string
  placeholder?: string
  maxTags?: number
  disabled?: boolean
}

export function TagInput(props: TagInputProps) {
  const [local, setLocal] = createSignal(() => props.defaultValue ?? [])
  const [draft, setDraft] = createSignal("")
  let root: HTMLDivElement | undefined
  const tags = () => props.value ?? local()
  const full = () => tags().length >= (props.maxTags ?? Infinity)
  const canAdd = () => !!draft().trim() && !full() && !tags().includes(draft().trim())
  const update = (next: string[]) => {
    flipKeyed(root, "[data-sd-tag-key]", "data-sd-tag-key", () => {
      setLocal(next)
      props.onValueChange?.(next)
      return true
    })
  }
  const focusInput = () => root?.querySelector("input")?.focus()
  const add = () => {
    if (props.disabled || full()) return
    const tag = draft().trim()
    if (tag && !tags().includes(tag)) update([...tags(), tag])
    setDraft("")
    focusInput()
  }
  const remove = (tag: string) => {
    if (props.disabled) return
    update(tags().filter((value) => value !== tag))
    focusInput()
  }
  return (
    <div
      ref={root}
      data-slot="tag-input"
      role="group"
      aria-label={props.label ?? "Tags"}
      data-disabled={props.disabled ? "" : undefined}
    >
      <For each={tags()}>
        {(tag) => (
          <span data-sd-tag-key={tag} data-slot="tag-input-chip">
            <span>{tag}</span>
            <Button
              aria-label={`Remove ${tag}`}
              data-sd-tag-remove=""
              disabled={props.disabled}
              onClick={() => remove(tag)}
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="m4.5 4.5 7 7m0-7-7 7" />
              </svg>
            </Button>
          </span>
        )}
      </For>
      <Input
        aria-label={props.label ?? "Tags"}
        value={draft()}
        onValueChange={setDraft}
        placeholder={full() ? "Limit reached" : (props.placeholder ?? "Add tag…")}
        disabled={props.disabled}
        readonly={full()}
        onKeyDown={(event) => {
          if (event.isComposing) return
          if (event.key === "Enter" || event.key === ",") {
            event.preventDefault()
            add()
          } else if (event.key === "Backspace" && !draft() && tags().length) {
            event.preventDefault()
            remove(tags().at(-1)!)
          }
        }}
      />
      <Button data-sd-tag-add="" aria-label="Add tag" disabled={props.disabled || !canAdd()} onClick={add}>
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
      </Button>
    </div>
  )
}
