"use client"
import type { ComponentProps } from "react"
import { Switch as SwitchPrimitive, SwitchThumb } from "@ui-sdk/react/switch"
import "./switch.css"

type SwitchProps = ComponentProps<typeof SwitchPrimitive> & {
  /** Track size. Defaults to `"md"`. */
  size?: "sm" | "md"
}

/** An on/off switch with its thumb built in. Label it by wrapping it in a `<label>`. */
function Switch({ size = "md", children: _, ...props }: SwitchProps) {
  return (
    <SwitchPrimitive data-size={size} {...props}>
      <SwitchThumb />
    </SwitchPrimitive>
  )
}

export { Switch }
export type { SwitchProps }
