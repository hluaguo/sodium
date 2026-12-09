import { useState } from "react"
import { Menu, MenuContent, MenuContextTrigger, MenuItem, MenuSeparator, MenuShortcut } from "@/components/ui/menu"

function Example() {
  const [last, setLast] = useState("nothing yet")

  return (
    <div style={{ display: "grid", gap: "0.75rem", justifyItems: "center" }}>
      <Menu onAction={(value) => setLast(String(value))}>
        <MenuContextTrigger
          tabIndex={0}
          aria-keyshortcuts="Shift+F10"
          style={{
            display: "grid",
            placeItems: "center",
            alignContent: "center",
            gap: "0.25rem",
            width: "14rem",
            height: "7rem",
            border: "1px solid var(--sd-border)",
            borderRadius: "var(--sd-radius-lg)",
            background: "var(--sd-surface)",
            fontSize: "0.875rem",
            textAlign: "center",
          }}
        >
          <span style={{ fontWeight: "500" }}>Quarterly report.pdf</span>
          <span style={{ color: "var(--sd-muted-fg)", fontSize: "0.8125rem" }}>
            Right-click, long-press or Shift+F10
          </span>
        </MenuContextTrigger>
        <MenuContent>
          <MenuItem value="open">
            Open<MenuShortcut>↵</MenuShortcut>
          </MenuItem>
          <MenuItem value="rename">
            Rename<MenuShortcut>R</MenuShortcut>
          </MenuItem>
          <MenuItem value="share">Share…</MenuItem>
          <MenuSeparator />
          <MenuItem value="delete" data-destructive>
            Move to trash
          </MenuItem>
        </MenuContent>
      </Menu>
      <span style={{ color: "var(--sd-muted-fg)", fontSize: "0.8125rem" }}>Last action: {last}</span>
    </div>
  )
}

export { Example }
