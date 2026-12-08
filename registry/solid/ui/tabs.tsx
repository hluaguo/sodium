import { createEffect, omit } from "solid-js"
import {
  Tabs as TabsPrimitive,
  TabsIndicator,
  TabsList as TabsListPrimitive,
  TabsPanel,
  TabsTab,
} from "@ui-sdk/solid/tabs"
import { observeIndicator } from "@/lib/sodium-flip"
import "./tabs.css"

type TabsListProps = Parameters<typeof TabsListPrimitive>[0] & {
  /** `"segmented"` (default) slides a raised pill; `"underline"` slides a bar. */
  variant?: "segmented" | "underline"
}

/** Tabs with a sliding indicator. Arrow keys move between tabs; agents call `setValue`. */
function Tabs(props: Parameters<typeof TabsPrimitive>[0]) {
  return <TabsPrimitive {...props} />
}

function TabsList(props: TabsListProps) {
  const rest = omit(props, "variant", "children")
  let indicatorEl: HTMLSpanElement | undefined
  createEffect(
    () => props.variant ?? "segmented",
    (variant) => (indicatorEl ? observeIndicator(indicatorEl, { squash: variant !== "underline" }) : undefined),
  )
  return (
    <TabsListPrimitive data-variant={props.variant ?? "segmented"} {...rest}>
      <TabsIndicator
        ref={(el) => {
          indicatorEl = el
        }}
      />
      {props.children}
    </TabsListPrimitive>
  )
}

export { Tabs, TabsList, TabsPanel, TabsTab }
export type { TabsListProps }
