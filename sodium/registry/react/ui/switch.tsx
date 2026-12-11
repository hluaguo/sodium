"use client"
import type { ComponentProps } from "react"
import { Switch as SwitchPrimitive, SwitchThumb } from "@ui-sdk/react/switch"
import "./switch.css"

type SwitchProps = ComponentProps<typeof SwitchPrimitive> & {
  size?: "sm" | "md"
}

function Switch({ size = "md", children: _, ...props }: SwitchProps) {
  return (
    <SwitchPrimitive data-size={size} {...props}>
      <SwitchThumb />
    </SwitchPrimitive>
  )
}

export { Switch }
export type { SwitchProps }
