"use client"
import type { ComponentProps } from "react"
import {
  Command,
  CommandInput,
  CommandList as CommandListPrimitive,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandItem,
  CommandItemIcon,
  CommandItemText,
  CommandItems,
  CommandPage,
  CommandSeparator,
  CommandShortcut,
  CommandStatus,
  createCommandController,
} from "@ui-sdk/react/command"
import { observeFilterFlip, observeHighlight } from "@/lib/sodium-flip"
import "./command.css"

function CommandList({ ref, ...props }: ComponentProps<typeof CommandListPrimitive>) {
  return (
    <CommandListPrimitive
      ref={(node) => {
        if (typeof ref === "function") ref(node)
        else if (ref && "current" in ref) (ref as { current: HTMLDivElement | null }).current = node
        if (!node) return
        const stopHighlight = observeHighlight(node, '[data-slot="command-item"]')
        const stopFlip = observeFilterFlip(node, '[data-slot="command-item"]')
        return () => {
          stopHighlight()
          stopFlip()
        }
      }}
      {...props}
    />
  )
}

export {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandItem,
  CommandItemIcon,
  CommandItemText,
  CommandItems,
  CommandPage,
  CommandSeparator,
  CommandShortcut,
  CommandStatus,
  createCommandController,
}
export type { CommandData, CommandDataItem, CommandDataGroup, CommandActionDetails } from "@ui-sdk/react/command"
