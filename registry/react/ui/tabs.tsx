"use client"
import type { ComponentProps } from "react"
import { Tabs, TabsIndicator, TabsList as TabsListPrimitive, TabsPanel, TabsTab } from "@ui-sdk/react/tabs"
import "./tabs.css"

type TabsListProps = ComponentProps<typeof TabsListPrimitive> & {
  /** `"segmented"` (default) slides a raised pill; `"underline"` slides a bar. */
  variant?: "segmented" | "underline"
}

/** The row of tabs, with a sliding indicator. Arrow keys move between tabs; agents call `setValue` on `Tabs`. */
function TabsList({ variant = "segmented", children, ...props }: TabsListProps) {
  return (
    <TabsListPrimitive data-variant={variant} {...props}>
      {(state) => (
        <>
          <TabsIndicator />
          {typeof children === "function" ? children(state) : children}
        </>
      )}
    </TabsListPrimitive>
  )
}

export { Tabs, TabsList, TabsPanel, TabsTab }
export type { TabsListProps }
