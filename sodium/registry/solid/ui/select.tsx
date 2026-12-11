import { createEffect, createSignal, omit } from "solid-js"
import {
  Select,
  SelectContent as SelectContentPrimitive,
  SelectGroup,
  SelectGroupLabel,
  SelectItem as SelectItemPrimitive,
  SelectItemIndicator,
  SelectLabel,
  SelectSeparator,
  SelectTrigger as SelectTriggerPrimitive,
  SelectValue,
} from "@ui-sdk/solid/select"
import { observeHighlight } from "@/lib/sodium-flip"
import "./select.css"

function SelectTrigger(props: Parameters<typeof SelectTriggerPrimitive>[0]) {
  const rest = omit(props, "children")
  return (
    <SelectTriggerPrimitive {...rest}>
      {props.children ?? <SelectValue />}
      <svg
        data-sd-chevron
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m5 6.5 3 3 3-3" />
      </svg>
    </SelectTriggerPrimitive>
  )
}

function SelectContent(props: Parameters<typeof SelectContentPrimitive>[0]) {
  const rest = omit(props, "ref")
  const [el, setEl] = createSignal<HTMLDivElement | undefined>()
  createEffect(
    () => el(),
    (node) => (node ? observeHighlight(node, '[data-slot="select-item"]') : undefined),
  )
  return (
    <SelectContentPrimitive
      sideOffset={8}
      {...rest}
      ref={(node) => {
        setEl(node)
        if (typeof props.ref === "function") props.ref(node)
      }}
    />
  )
}

function SelectItem(props: Parameters<typeof SelectItemPrimitive>[0]) {
  const rest = omit(props, "children")
  return (
    <SelectItemPrimitive {...rest}>
      {props.children}
      <SelectItemIndicator aria-hidden="true">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
      </SelectItemIndicator>
    </SelectItemPrimitive>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
