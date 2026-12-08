import { omit } from "solid-js"
import {
  Collapsible,
  CollapsiblePanel as CollapsiblePanelPrimitive,
  CollapsibleTrigger as CollapsibleTriggerPrimitive,
} from "@ui-sdk/solid/collapsible"
import "./collapsible.css"

/** Shows or hides the panel, with a chevron. */
function CollapsibleTrigger(props: Parameters<typeof CollapsibleTriggerPrimitive>[0]) {
  const rest = omit(props, "children")
  return (
    <CollapsibleTriggerPrimitive {...rest}>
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
    </CollapsibleTriggerPrimitive>
  )
}

function CollapsiblePanel(props: Parameters<typeof CollapsiblePanelPrimitive>[0]) {
  const rest = omit(props, "children")
  return (
    <CollapsiblePanelPrimitive {...rest}>
      {(state) => {
        const children = props.children
        return <div data-sd-panel-inner>{typeof children === "function" ? children(state) : children}</div>
      }}
    </CollapsiblePanelPrimitive>
  )
}

export { Collapsible, CollapsiblePanel, CollapsibleTrigger }
