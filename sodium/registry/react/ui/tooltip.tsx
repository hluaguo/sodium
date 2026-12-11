"use client"
import type { ComponentProps } from "react"
import {
  Tooltip,
  TooltipArrow,
  TooltipContent as TooltipContentPrimitive,
  TooltipTrigger as TooltipTriggerPrimitive,
} from "@ui-sdk/react/tooltip"
import { buttonAttrs, type ButtonSize, type ButtonVariant } from "./button"
import "./tooltip.css"

type Look = { variant?: ButtonVariant; size?: ButtonSize }

function TooltipTrigger({ variant = "ghost", size, ...props }: ComponentProps<typeof TooltipTriggerPrimitive> & Look) {
  return <TooltipTriggerPrimitive {...buttonAttrs(variant, size)} {...props} />
}

type TooltipContentProps = ComponentProps<typeof TooltipContentPrimitive> & {
  arrow?: boolean
}

function TooltipContent({ arrow, children, ...props }: TooltipContentProps) {
  return (
    <TooltipContentPrimitive sideOffset={8} {...props}>
      {(state) => (
        <>
          {typeof children === "function" ? children(state) : children}
          {arrow && <TooltipArrow />}
        </>
      )}
    </TooltipContentPrimitive>
  )
}

export { Tooltip, TooltipContent, TooltipTrigger }
export type { TooltipContentProps }
