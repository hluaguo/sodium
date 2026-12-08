import { useState } from "react"
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from "@/components/ui/menu"

function Example() {
  const [pinned, setPinned] = useState(false)
  const [last, setLast] = useState("nothing yet")

  return (
    <div style={{ display: "grid", gap: "0.75rem", justifyItems: "center" }}>
      <Menu onAction={(value) => setLast(String(value))}>
        <MenuTrigger>Project actions</MenuTrigger>
        <MenuContent>
          <MenuGroup>
            <MenuGroupLabel>Apollo</MenuGroupLabel>
            <MenuItem value="rename">
              Rename<MenuShortcut>R</MenuShortcut>
            </MenuItem>
            <MenuItem value="duplicate">
              Duplicate<MenuShortcut>⌘D</MenuShortcut>
            </MenuItem>
            <MenuCheckboxItem value="pin" checked={pinned} onCheckedChange={(checked) => setPinned(checked)}>
              Pin to sidebar
            </MenuCheckboxItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuItem value="delete" data-destructive="">
            Delete
          </MenuItem>
        </MenuContent>
      </Menu>
      <span style={{ color: "var(--sd-muted-fg)", fontSize: "0.8125rem" }}>Last action: {last}</span>
    </div>
  )
}

export { Example }
