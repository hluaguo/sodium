"use client"
import type { ComponentProps } from "react"
import { Button as ButtonPrimitive } from "@ui-sdk/react/button"
import "./button.css"

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "accent"
type ButtonSize = "sm" | "md" | "lg" | "icon"

type ButtonProps = ComponentProps<typeof ButtonPrimitive> & {
  /** Visual weight. Defaults to `"primary"`. */
  variant?: ButtonVariant
  /** Height and padding. `"icon"` makes a square button; give it an `aria-label`. */
  size?: ButtonSize
}

/**
 * Attributes that give any element Sodium's button look.
 * Spread them on another component's trigger, like `<DialogTrigger {...buttonAttrs("outline")}>`.
 */
function buttonAttrs(variant: ButtonVariant = "primary", size: ButtonSize = "md") {
  return { "data-sd-button": "", "data-variant": variant, "data-size": size }
}

/**
 * A button that tracks async work: return a Promise from `onClick` and it stays
 * pending (`data-pending`, `aria-busy`) until the Promise settles.
 */
function Button({ variant = "primary", size = "md", ...props }: ButtonProps) {
  return <ButtonPrimitive data-variant={variant} data-size={size} {...props} />
}

export { Button, buttonAttrs }
export type { ButtonProps, ButtonSize, ButtonVariant }
