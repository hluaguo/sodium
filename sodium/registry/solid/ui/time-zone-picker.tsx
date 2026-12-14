import { createMemo, For, Show } from "solid-js"
import { timeZoneItems, type TimeZonePickerProps } from "@/lib/sodium-time-zone-picker"
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "./combobox"
import "./time-zone-picker.css"

export type { TimeZoneOption, TimeZonePickerProps } from "@/lib/sodium-time-zone-picker"

export function TimeZonePicker(props: TimeZonePickerProps) {
  const items = createMemo(() => timeZoneItems(props))
  return (
    <div data-slot="time-zone-picker">
      <Combobox
        items={items()}
        value={props.value}
        defaultValue={props.defaultValue}
        name={props.name}
        disabled={props.disabled}
        autoHighlight
        onValueChange={(value, details) => props.onValueChange?.(value, details)}
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <circle cx="8" cy="8" r="6.5" />
          <ellipse cx="8" cy="8" rx="2.75" ry="6.5" />
          <path d="M1.5 8h13" />
        </svg>
        <ComboboxInput
          aria-label={props.label ?? "Time zone"}
          placeholder={props.placeholder ?? "Find a time zone"}
          onFocus={(event) => {
            if (props.selectOnFocus) event.currentTarget.select()
          }}
        />
        <ComboboxContent data-sd-zone-options="" empty="No matching time zones.">
          <For each={items()} keyed={(zone) => zone.value}>
            {(zone) => (
              <ComboboxItem value={zone().value} label={zone().label} keywords={zone().keywords}>
                <span data-sd-zone-name="">
                  {zone().label}
                  <span data-sd-zone-offset="">{zone().offset}</span>
                </span>
                <Show when={zone().time}>
                  <time datetime={zone().datetime}>{zone().time}</time>
                </Show>
              </ComboboxItem>
            )}
          </For>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}
