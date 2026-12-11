"use client"
import type { ComponentProps } from "react"
import { Toggle as TogglePrimitive, ToggleGroup as ToggleGroupPrimitive, ToggleIcon } from "@ui-sdk/react/toggle"
import "./toggle.css"

type Look = {
  variant?: "ghost" | "outline"
  size?: "sm" | "md" | "lg"
}

function Toggle({ variant = "ghost", size = "md", ...props }: ComponentProps<typeof TogglePrimitive> & Look) {
  return <TogglePrimitive data-variant={variant} data-size={size} {...props} />
}

function ToggleGroup({
  variant = "outline",
  size = "md",
  ...props
}: ComponentProps<typeof ToggleGroupPrimitive> & Look) {
  return <ToggleGroupPrimitive data-variant={variant} data-size={size} {...props} />
}

export { Toggle, ToggleGroup, ToggleIcon }
