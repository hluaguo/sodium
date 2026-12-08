import { omit } from "solid-js"
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel as AccordionPanelPrimitive,
  AccordionTrigger as AccordionTriggerPrimitive,
} from "@ui-sdk/solid/accordion"
import "./accordion.css"

/** The item's heading button, wrapped in its heading, with a chevron. */
function AccordionTrigger(props: Parameters<typeof AccordionTriggerPrimitive>[0]) {
  const rest = omit(props, "children")
  return (
    <AccordionHeader>
      <AccordionTriggerPrimitive {...rest}>
        {props.children}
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
          <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
        </svg>
      </AccordionTriggerPrimitive>
    </AccordionHeader>
  )
}

/** The item's content. Animates its height; padding lives on an inner element so the animation stays exact. */
function AccordionPanel(props: Parameters<typeof AccordionPanelPrimitive>[0]) {
  const rest = omit(props, "children")
  return (
    <AccordionPanelPrimitive {...rest}>
      {(state) => {
        const children = props.children
        return <div data-sd-panel-inner>{typeof children === "function" ? children(state) : children}</div>
      }}
    </AccordionPanelPrimitive>
  )
}

export { Accordion, AccordionItem, AccordionPanel, AccordionTrigger }
