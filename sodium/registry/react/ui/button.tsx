"use client"
import type { ComponentProps } from "react"
import { Button as ButtonPrimitive } from "@ui-sdk/react/button"
import "./button.css"

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "accent"
type ButtonSize = "sm" | "md" | "lg" | "icon"

type ButtonProps = ComponentProps<typeof ButtonPrimitive> & {
  variant?: ButtonVariant
  size?: ButtonSize
}

function buttonAttrs(variant: ButtonVariant = "primary", size: ButtonSize = "md") {
  return { "data-sd-button": "", "data-variant": variant, "data-size": size }
}

function Button({ variant = "primary", size = "md", ...props }: ButtonProps) {
  return <ButtonPrimitive data-variant={variant} data-size={size} {...props} />
}

export { Button, buttonAttrs }
export type { ButtonProps, ButtonSize, ButtonVariant }
