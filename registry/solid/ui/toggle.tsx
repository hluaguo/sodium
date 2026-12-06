import { omit } from "solid-js"
import { Toggle as TogglePrimitive, ToggleGroup as ToggleGroupPrimitive, ToggleIcon } from "@ui-sdk/solid/toggle"
import "./toggle.css"

type Look = {
  /** `"ghost"` (default) has no border; `"outline"` does. */
  variant?: "ghost" | "outline"
  size?: "sm" | "md" | "lg"
}

/** A two-state button, like Bold. Keep its label the same in both states; `aria-pressed` says which. */
function Toggle(props: Parameters<typeof TogglePrimitive>[0] & Look) {
  const rest = omit(props, "variant", "size")
  return <TogglePrimitive data-variant={props.variant ?? "ghost"} data-size={props.size ?? "md"} {...rest} />
}

/** A row of toggles. Single choice by default, or `multiple`. Arrow keys move between them. */
function ToggleGroup(props: Parameters<typeof ToggleGroupPrimitive>[0] & Look) {
  const rest = omit(props, "variant", "size")
  return <ToggleGroupPrimitive data-variant={props.variant ?? "outline"} data-size={props.size ?? "md"} {...rest} />
}

export { Toggle, ToggleGroup, ToggleIcon }
