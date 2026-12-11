"use client"
import type { ComponentProps } from "react"
import {
  Combobox,
  ComboboxContent as ComboboxContentPrimitive,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput as ComboboxInputPrimitive,
  ComboboxItem as ComboboxItemPrimitive,
  ComboboxItemIndicator,
  ComboboxLabel,
  ComboboxList,
  ComboboxSeparator,
  ComboboxTrigger,
} from "@ui-sdk/react/combobox"
import { observeFilterFlip, observeHighlight } from "@/lib/sodium-flip"
import "./combobox.css"

function ComboboxInput(props: ComponentProps<typeof ComboboxInputPrimitive>) {
  return (
    <div data-sd-combobox-field="">
      <ComboboxInputPrimitive {...props} />
      <ComboboxTrigger aria-label="Show options">
        <svg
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
      </ComboboxTrigger>
    </div>
  )
}

type ComboboxContentProps = ComponentProps<typeof ComboboxContentPrimitive> & {
  empty?: string
}

function ComboboxContent({ empty = "No results.", children, ...props }: ComboboxContentProps) {
  return (
    <ComboboxContentPrimitive sideOffset={8} {...props}>
      {empty !== "" && <ComboboxEmpty>{empty}</ComboboxEmpty>}
      <ComboboxList
        ref={(node) => {
          if (!node) return
          const stopHighlight = observeHighlight(node, '[data-slot="combobox-item"]')
          const stopFlip = observeFilterFlip(node, '[data-slot="combobox-item"]')
          return () => {
            stopHighlight()
            stopFlip()
          }
        }}
      >
        {children}
      </ComboboxList>
    </ComboboxContentPrimitive>
  )
}

function ComboboxItem({ children, ...props }: ComponentProps<typeof ComboboxItemPrimitive>) {
  return (
    <ComboboxItemPrimitive {...props}>
      {(state) => (
        <>
          {typeof children === "function" ? children(state) : children}
          <ComboboxItemIndicator aria-hidden="true">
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
          </ComboboxItemIndicator>
        </>
      )}
    </ComboboxItemPrimitive>
  )
}

export {
  Combobox,
  ComboboxContent,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxSeparator,
}
export type { ComboboxContentProps }
