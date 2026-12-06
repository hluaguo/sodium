import { createSignal } from "solid-js"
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
  const [pinned, setPinned] = createSignal(false)
  const [last, setLast] = createSignal("nothing yet")

  return (
    <div style={{ display: "grid", gap: "0.75rem", "justify-items": "center" }}>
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
            <MenuCheckboxItem value="pin" checked={pinned()} onCheckedChange={(checked) => setPinned(checked)}>
              Pin to sidebar
            </MenuCheckboxItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuItem value="delete" data-destructive>
            Delete
          </MenuItem>
        </MenuContent>
      </Menu>
      <span style={{ color: "var(--sd-muted-fg)", "font-size": "0.8125rem" }}>Last action: {last()}</span>
    </div>
  )
}

export { Example }
