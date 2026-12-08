"use client"
import type { ComponentProps } from "react"
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel as AccordionPanelPrimitive,
  AccordionTrigger as AccordionTriggerPrimitive,
} from "@ui-sdk/react/accordion"
import "./accordion.css"

/** The item's heading button, wrapped in its heading, with a chevron. */
function AccordionTrigger({ children, ...props }: ComponentProps<typeof AccordionTriggerPrimitive>) {
  return (
    <AccordionHeader>
      <AccordionTriggerPrimitive {...props}>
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
      </AccordionTriggerPrimitive>
    </AccordionHeader>
  )
}

/** The item's content. Animates its height; padding lives on an inner element so the animation stays exact. */
function AccordionPanel({ children, ...props }: ComponentProps<typeof AccordionPanelPrimitive>) {
  return (
    <AccordionPanelPrimitive {...props}>
      {(state) => <div data-sd-panel-inner="">{typeof children === "function" ? children(state) : children}</div>}
    </AccordionPanelPrimitive>
  )
}

export { Accordion, AccordionItem, AccordionPanel, AccordionTrigger }
