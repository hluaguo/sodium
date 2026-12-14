import type { Values } from "../lib/playground-data"
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuShortcut, MenuTrigger } from "@/components/ui/menu"

export function MenuDemo(props: { v: Values }) {
  return (
    <Menu>
      <MenuTrigger>Project actions</MenuTrigger>
      <MenuContent side={props.v.side} align={props.v.align}>
        <MenuItem value="rename">
          Rename<MenuShortcut>R</MenuShortcut>
        </MenuItem>
        <MenuItem value="duplicate">
          Duplicate<MenuShortcut>⌘D</MenuShortcut>
        </MenuItem>
        <MenuSeparator />
        <MenuItem value="delete" data-destructive>
          Delete
        </MenuItem>
      </MenuContent>
    </Menu>
  )
}
