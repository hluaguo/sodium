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

/**
 * The element the tooltip describes. Looks like a ghost Button; pass `render`
 * to use another trigger, like `render={(p) => <PopoverTrigger {...p} />}`.
 */
function TooltipTrigger({ variant = "ghost", size, ...props }: ComponentProps<typeof TooltipTriggerPrimitive> & Look) {
  return <TooltipTriggerPrimitive {...buttonAttrs(variant, size)} {...props} />
}

type TooltipContentProps = ComponentProps<typeof TooltipContentPrimitive> & {
  /** Point at the trigger. Defaults to `false`. */
  arrow?: boolean
}

/** A short hint. Not for anything interactive: use a Popover for that. */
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
