"use client"
import { useCallback, type ComponentProps } from "react"
import {
  Command as CommandPrimitive,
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
} from "@ui-sdk/react/command"
import { observeFilterFlip, observeHighlight } from "@/lib/sodium-flip"
import "./command.css"

type Ref<T> = ((node: T | null) => void) | { current: T | null } | null | undefined

function assign<T>(ref: Ref<T>, node: T | null) {
  if (typeof ref === "function") ref(node)
  else if (ref) ref.current = node
}

function Command({ ref, ...props }: ComponentProps<typeof CommandPrimitive>) {
  const attach = useCallback(
    (node: HTMLDivElement | null) => {
      assign(ref as Ref<HTMLDivElement>, node)
      const list = node?.querySelector<HTMLElement>('[data-slot="command-list"]')
      if (!list) return
      const stopHighlight = observeHighlight(list, '[data-slot="command-item"]')
      const stopFlip = observeFilterFlip(list, '[data-slot="command-item"]')
      return () => {
        stopHighlight()
        stopFlip()
        assign(ref as Ref<HTMLDivElement>, null)
      }
    },
    [ref],
  )
  return <CommandPrimitive ref={attach} {...props} />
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
