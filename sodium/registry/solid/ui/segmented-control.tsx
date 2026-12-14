import { omit } from "solid-js"
import {
  SegmentedControl as Primitive,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/solid/segmented-control"
import "./segmented-control.css"

export type SegmentedControlProps<T extends string = string> = Parameters<typeof Primitive<T>>[0] & {
  size?: "xs" | "sm" | "md" | "lg"
}

export function SegmentedControl<T extends string = string>(props: SegmentedControlProps<T>) {
  const rest = omit(props, "size", "children")
  return (
    <Primitive<T> {...rest} data-sd-segmented="" data-size={props.size ?? "md"}>
      <SegmentedControlIndicator />
      {props.children}
    </Primitive>
  )
}

export { SegmentedControlItem }
