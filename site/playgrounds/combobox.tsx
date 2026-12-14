import type { Values } from "../lib/playground-data"
import { For } from "solid-js"
import { frameworks } from "../lib/playground-data"
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxLabel } from "@/components/ui/combobox"

export function ComboboxDemo(props: { v: Values }) {
  return (
    <div style={{ width: "16rem" }}>
      <Combobox items={frameworks} disabled={props.v.disabled}>
        <ComboboxLabel>Framework</ComboboxLabel>
        <ComboboxInput placeholder={props.v.placeholder} />
        <ComboboxContent>
          <For each={frameworks}>
            {(f) => (
              <ComboboxItem value={f.value} label={f.label}>
                {f.label}
              </ComboboxItem>
            )}
          </For>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}
