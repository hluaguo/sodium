import { For } from "solid-js"
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxLabel } from "@/components/ui/combobox"

const countries = [
  { value: "br", label: "Brazil" },
  { value: "ca", label: "Canada" },
  { value: "de", label: "Germany" },
  { value: "in", label: "India" },
  { value: "jp", label: "Japan" },
  { value: "ke", label: "Kenya" },
]

function Example() {
  return (
    <div style={{ width: "16rem" }}>
      <Combobox items={countries}>
        <ComboboxLabel>Country</ComboboxLabel>
        <ComboboxInput placeholder="Search countries" />
        <ComboboxContent empty="No countries found.">
          <For each={countries}>
            {(c) => (
              <ComboboxItem value={c.value} label={c.label}>
                {c.label}
              </ComboboxItem>
            )}
          </For>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}

export { Example }
