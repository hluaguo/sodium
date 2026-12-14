"use client"

import {
  SegmentedControl as Primitive,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"
import "./segmented-control.css"

export type SegmentedControlProps<T extends string = string> = Parameters<typeof Primitive<T>>[0] & {
  size?: "xs" | "sm" | "md" | "lg"
}

export function SegmentedControl<T extends string = string>({
  size = "md",
  children,
  ...props
}: SegmentedControlProps<T>) {
  return (
    <Primitive<T> {...props} data-sd-segmented="" data-size={size}>
      {(state) => (
        <>
          <SegmentedControlIndicator />
          {typeof children === "function" ? children(state) : children}
        </>
      )}
    </Primitive>
  )
}

export { SegmentedControlItem }
