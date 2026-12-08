import { Fragment } from "react"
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
          {groups.map((group, i) => (
            <Fragment key={group.label}>
              {i > 0 && <SelectSeparator />}
              <SelectGroup>
                <SelectGroupLabel>{group.label}</SelectGroupLabel>
                {group.items.map((font) => (
                  <SelectItem key={font.value} value={font.value}>
                    {font.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </Fragment>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export { Example }
