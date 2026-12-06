import { omit } from "solid-js"
import {
  Popover,
  PopoverArrow,
  PopoverClose as PopoverClosePrimitive,
  PopoverContent as PopoverContentPrimitive,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger as PopoverTriggerPrimitive,
} from "@ui-sdk/solid/popover"
import { buttonAttrs, type ButtonSize, type ButtonVariant } from "./button"
import "./popover.css"

type Look = { variant?: ButtonVariant; size?: ButtonSize }

/** Opens the popover. Looks like an outline Button unless you pass `variant`. */
function PopoverTrigger(props: Parameters<typeof PopoverTriggerPrimitive>[0] & Look) {
  const rest = omit(props, "variant", "size")
  return <PopoverTriggerPrimitive {...buttonAttrs(props.variant ?? "outline", props.size)} {...rest} />
}

function PopoverClose(props: Parameters<typeof PopoverClosePrimitive>[0] & Look) {
  const rest = omit(props, "variant", "size")
  return <PopoverClosePrimitive {...buttonAttrs(props.variant ?? "outline", props.size ?? "sm")} {...rest} />
}

/** Floating panel anchored to the trigger. Flips away from screen edges on its own. */
function PopoverContent(props: Parameters<typeof PopoverContentPrimitive>[0]) {
  return <PopoverContentPrimitive sideOffset={8} {...props} />
}

export { Popover, PopoverArrow, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger }
