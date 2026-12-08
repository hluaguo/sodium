"use client"
import type { ComponentProps } from "react"
import {
  Popover,
  PopoverArrow,
  PopoverClose as PopoverClosePrimitive,
  PopoverContent as PopoverContentPrimitive,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger as PopoverTriggerPrimitive,
} from "@ui-sdk/react/popover"
import { buttonAttrs, type ButtonSize, type ButtonVariant } from "./button"
import "./popover.css"

type Look = { variant?: ButtonVariant; size?: ButtonSize }

/** Opens the popover. Looks like an outline Button unless you pass `variant`. */
function PopoverTrigger({
  variant = "outline",
  size,
  ...props
}: ComponentProps<typeof PopoverTriggerPrimitive> & Look) {
  return <PopoverTriggerPrimitive {...buttonAttrs(variant, size)} {...props} />
}

function PopoverClose({
  variant = "outline",
  size = "sm",
  ...props
}: ComponentProps<typeof PopoverClosePrimitive> & Look) {
  return <PopoverClosePrimitive {...buttonAttrs(variant, size)} {...props} />
}

/** Floating panel anchored to the trigger. Flips away from screen edges on its own. */
function PopoverContent(props: ComponentProps<typeof PopoverContentPrimitive>) {
  return <PopoverContentPrimitive sideOffset={8} {...props} />
}

export { Popover, PopoverArrow, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger }
