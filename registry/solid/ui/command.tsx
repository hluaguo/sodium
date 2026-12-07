import { createEffect, createSignal, omit } from "solid-js"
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
} from "@ui-sdk/solid/command"
import { observeFilterFlip, observeHighlight } from "@/lib/sodium-flip"
import "./command.css"

function CommandList(props: Parameters<typeof CommandListPrimitive>[0]) {
  const rest = omit(props, "ref")
  const [el, setEl] = createSignal<HTMLDivElement | undefined>()
  createEffect(
    () => el(),
    (node) => {
      if (!node) return
      const stopHighlight = observeHighlight(node, '[data-slot="command-item"]')
      const stopFlip = observeFilterFlip(node, '[data-slot="command-item"]')
      return () => {
        stopHighlight()
        stopFlip()
      }
    },
  )
  return (
    <CommandListPrimitive
      {...rest}
      ref={(node) => {
        setEl(node)
        if (typeof props.ref === "function") props.ref(node)
      }}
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
export type { CommandData, CommandDataItem, CommandDataGroup, CommandActionDetails } from "@ui-sdk/solid/command"
