import { omit } from "solid-js"
import { Toggle as TogglePrimitive, ToggleGroup as ToggleGroupPrimitive, ToggleIcon } from "@ui-sdk/solid/toggle"
import "./toggle.css"

type Look = {
  variant?: "ghost" | "outline"
  size?: "sm" | "md" | "lg"
}

function Toggle(props: Parameters<typeof TogglePrimitive>[0] & Look) {
  const rest = omit(props, "variant", "size")
  return <TogglePrimitive data-variant={props.variant ?? "ghost"} data-size={props.size ?? "md"} {...rest} />
}

function ToggleGroup(props: Parameters<typeof ToggleGroupPrimitive>[0] & Look) {
  const rest = omit(props, "variant", "size")
  return <ToggleGroupPrimitive data-variant={props.variant ?? "outline"} data-size={props.size ?? "md"} {...rest} />
}

export { Toggle, ToggleGroup, ToggleIcon }
