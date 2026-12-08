"use client"
import type { ComponentProps } from "react"
import { Toggle as TogglePrimitive, ToggleGroup as ToggleGroupPrimitive, ToggleIcon } from "@ui-sdk/react/toggle"
import "./toggle.css"

type Look = {
  /** `"ghost"` (default) has no border; `"outline"` does. */
  variant?: "ghost" | "outline"
  size?: "sm" | "md" | "lg"
}

/** A two-state button, like Bold. Keep its label the same in both states; `aria-pressed` says which. */
function Toggle({ variant = "ghost", size = "md", ...props }: ComponentProps<typeof TogglePrimitive> & Look) {
  return <TogglePrimitive data-variant={variant} data-size={size} {...props} />
}

/** A row of toggles. Single choice by default, or `multiple`. Arrow keys move between them. */
function ToggleGroup({
  variant = "outline",
  size = "md",
  ...props
}: ComponentProps<typeof ToggleGroupPrimitive> & Look) {
  return <ToggleGroupPrimitive data-variant={variant} data-size={size} {...props} />
}

export { Toggle, ToggleGroup, ToggleIcon }
