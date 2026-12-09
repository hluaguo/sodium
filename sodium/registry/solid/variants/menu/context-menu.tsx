import { createSignal } from "solid-js"
import { Menu, MenuContent, MenuContextTrigger, MenuItem, MenuSeparator, MenuShortcut } from "@/components/ui/menu"

function Example() {
  const [last, setLast] = createSignal("nothing yet")

  return (
    <div style={{ display: "grid", gap: "0.75rem", "justify-items": "center" }}>
      <Menu onAction={(value) => setLast(String(value))}>
        <MenuContextTrigger
          tabindex={0}
          aria-keyshortcuts="Shift+F10"
          style={{
            display: "grid",
            "place-items": "center",
            "align-content": "center",
            gap: "0.25rem",
            width: "14rem",
            height: "7rem",
            border: "1px solid var(--sd-border)",
            "border-radius": "var(--sd-radius-lg)",
            background: "var(--sd-surface)",
            "font-size": "0.875rem",
            "text-align": "center",
          }}
        >
          <span style={{ "font-weight": "500" }}>Quarterly report.pdf</span>
          <span style={{ color: "var(--sd-muted-fg)", "font-size": "0.8125rem" }}>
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
      <span style={{ color: "var(--sd-muted-fg)", "font-size": "0.8125rem" }}>Last action: {last()}</span>
    </div>
  )
}

export { Example }
