import { For } from "solid-js"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
} from "@/components/ui/select"

const groups = [
  {
    label: "Sans serif",
    items: [
      { value: "geist", label: "Geist" },
      { value: "inter", label: "Inter" },
    ],
  },
  {
    label: "Monospace",
    items: [
      { value: "geist-mono", label: "Geist Mono" },
      { value: "jetbrains-mono", label: "JetBrains Mono" },
    ],
  },
]

const fonts = groups.flatMap((group) => group.items)

function Example() {
  return (
    <div style={{ width: "14rem" }}>
      <Select items={fonts} defaultValue="geist">
        <SelectLabel>Font</SelectLabel>
        <SelectTrigger />
        <SelectContent>
          <For each={groups}>
            {(group, i) => (
              <>
                {i() > 0 && <SelectSeparator />}
                <SelectGroup>
                  <SelectGroupLabel>{group.label}</SelectGroupLabel>
                  <For each={group.items}>{(font) => <SelectItem value={font.value}>{font.label}</SelectItem>}</For>
                </SelectGroup>
              </>
            )}
          </For>
        </SelectContent>
      </Select>
    </div>
  )
}

export { Example }
