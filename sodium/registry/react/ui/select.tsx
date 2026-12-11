"use client"
import type { ComponentProps } from "react"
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
} from "@ui-sdk/react/select"
import { observeHighlight } from "@/lib/sodium-flip"
import "./select.css"

function SelectTrigger({ children, ...props }: ComponentProps<typeof SelectTriggerPrimitive>) {
  return (
    <SelectTriggerPrimitive {...props}>
      {(state) => (
        <>
          {(typeof children === "function" ? children(state) : children) ?? <SelectValue />}
          <svg
            data-sd-chevron=""
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m5 6.5 3 3 3-3" />
          </svg>
        </>
      )}
    </SelectTriggerPrimitive>
  )
}

function SelectContent({ ref, ...props }: ComponentProps<typeof SelectContentPrimitive>) {
  return (
    <SelectContentPrimitive
      sideOffset={8}
      ref={(node) => {
        if (typeof ref === "function") ref(node)
        else if (ref && "current" in ref) (ref as { current: HTMLDivElement | null }).current = node
        if (!node) return
        return observeHighlight(node, '[data-slot="select-item"]')
      }}
      {...props}
    />
  )
}

function SelectItem({ children, ...props }: ComponentProps<typeof SelectItemPrimitive>) {
  return (
    <SelectItemPrimitive {...props}>
      {(state) => (
        <>
          {typeof children === "function" ? children(state) : children}
          <SelectItemIndicator aria-hidden="true">
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m3.5 8.5 3 3 6-7" />
            </svg>
          </SelectItemIndicator>
        </>
      )}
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
