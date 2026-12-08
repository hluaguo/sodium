import type { ChangeDetails } from "@ui-sdk/core"
import type { SelectValueChangeReason } from "@ui-sdk/core/select"
import { For } from "solid-js"
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "./select"
import "./multi-select-tags.css"

export type TagOption = { value: string; label: string; disabled?: boolean }
export type MultiSelectTagsProps = {
  items: TagOption[]
  value?: string[]
  defaultValue?: string[]
  label?: string
  placeholder?: string
  disabled?: boolean
  onValueChange?: (value: string[], details: ChangeDetails<SelectValueChangeReason>) => void
}
export function MultiSelectTags(props: MultiSelectTagsProps) {
  return (
    <div data-slot="multi-select-tags">
      <Select
        multiple
        items={props.items}
        value={props.value}
        defaultValue={props.defaultValue}
        disabled={props.disabled}
        onValueChange={(value, details) =>
          props.onValueChange?.(Array.isArray(value) ? (value as string[]) : [], details)
        }
      >
        <SelectTrigger aria-label={props.label ?? "Tags"}>
          <SelectValue placeholder={props.placeholder ?? "Choose tags"}>
            {(state) =>
              state.labels.length ? (
                <span data-sd-selected-tags="">
                  <For each={state.labels}>{(label) => <span data-sd-tag="">{label}</span>}</For>
                </span>
              ) : (
                (props.placeholder ?? "Choose tags")
              )
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent data-sd-tag-content="">
          <For each={props.items}>
            {(item) => (
              <SelectItem value={item.value} label={item.label} disabled={item.disabled}>
                {item.label}
              </SelectItem>
            )}
          </For>
        </SelectContent>
      </Select>
    </div>
  )
}
