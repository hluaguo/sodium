import { omit } from "solid-js"
import { Button as ButtonPrimitive } from "@ui-sdk/solid/button"
import "./button.css"

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "accent"
type ButtonSize = "sm" | "md" | "lg" | "icon"

type ButtonProps = Parameters<typeof ButtonPrimitive>[0] & {
  variant?: ButtonVariant
  size?: ButtonSize
}

function buttonAttrs(variant: ButtonVariant = "primary", size: ButtonSize = "md") {
  return { "data-sd-button": "", "data-variant": variant, "data-size": size }
}

function Button(props: ButtonProps) {
  const rest = omit(props, "variant", "size")
  return <ButtonPrimitive data-variant={props.variant ?? "primary"} data-size={props.size ?? "md"} {...rest} />
}

export { Button, buttonAttrs }
export type { ButtonProps, ButtonSize, ButtonVariant }
