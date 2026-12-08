"use client"
import type { ComponentProps } from "react"
import {
  Collapsible,
  CollapsiblePanel as CollapsiblePanelPrimitive,
  CollapsibleTrigger as CollapsibleTriggerPrimitive,
} from "@ui-sdk/react/collapsible"
import "./collapsible.css"

/** Shows or hides the panel, with a chevron. */
function CollapsibleTrigger({ children, ...props }: ComponentProps<typeof CollapsibleTriggerPrimitive>) {
  return (
    <CollapsibleTriggerPrimitive {...props}>
      {(state) => (
        <>
          {typeof children === "function" ? children(state) : children}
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
            <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
          </svg>
        </>
      )}
    </CollapsibleTriggerPrimitive>
  )
}

/** The content. Animates its height; padding lives on an inner element so the animation stays exact. */
function CollapsiblePanel({ children, ...props }: ComponentProps<typeof CollapsiblePanelPrimitive>) {
  return (
    <CollapsiblePanelPrimitive {...props}>
      {(state) => <div data-sd-panel-inner="">{typeof children === "function" ? children(state) : children}</div>}
    </CollapsiblePanelPrimitive>
  )
}

export { Collapsible, CollapsiblePanel, CollapsibleTrigger }
