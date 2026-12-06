import { For } from "solid-js"
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxLabel } from "@/components/ui/combobox"

const frameworks = [
  { value: "solidstart", label: "SolidStart" },
  { value: "astro", label: "Astro" },
  { value: "vite", label: "Vite" },
  { value: "tanstack", label: "TanStack Start" },
  { value: "vinxi", label: "Vinxi" },
]

function Example() {
  return (
    <div style={{ width: "16rem" }}>
      <Combobox items={frameworks}>
        <ComboboxLabel>Framework</ComboboxLabel>
        <ComboboxInput placeholder="Search frameworks" />
        <ComboboxContent empty="No frameworks found.">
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

export { Example }
