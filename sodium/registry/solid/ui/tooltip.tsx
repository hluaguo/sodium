import { omit, Show } from "solid-js"
import {
  Tooltip,
  TooltipArrow,
  TooltipContent as TooltipContentPrimitive,
  TooltipTrigger as TooltipTriggerPrimitive,
} from "@ui-sdk/solid/tooltip"
import { buttonAttrs, type ButtonSize, type ButtonVariant } from "./button"
import "./tooltip.css"

type Look = { variant?: ButtonVariant; size?: ButtonSize }

function TooltipTrigger(props: Parameters<typeof TooltipTriggerPrimitive>[0] & Look) {
  const rest = omit(props, "variant", "size")
  return <TooltipTriggerPrimitive {...buttonAttrs(props.variant ?? "ghost", props.size)} {...rest} />
}

type TooltipContentProps = Parameters<typeof TooltipContentPrimitive>[0] & {
  arrow?: boolean
}

function TooltipContent(props: TooltipContentProps) {
  const rest = omit(props, "arrow", "children")
  return (
    <TooltipContentPrimitive sideOffset={8} {...rest}>
      {props.children}
      <Show when={props.arrow}>
        <TooltipArrow />
      </Show>
    </TooltipContentPrimitive>
  )
}

export { Tooltip, TooltipContent, TooltipTrigger }
export type { TooltipContentProps }
