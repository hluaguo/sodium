import { omit } from "solid-js"
import { Switch as SwitchPrimitive, SwitchThumb } from "@ui-sdk/solid/switch"
import "./switch.css"

type SwitchProps = Parameters<typeof SwitchPrimitive>[0] & {
  /** Track size. Defaults to `"md"`. */
  size?: "sm" | "md"
}

/** An on/off switch with its thumb built in. Label it by wrapping it in a `<label>`. */
function Switch(props: SwitchProps) {
  const rest = omit(props, "size", "children")
  return (
    <SwitchPrimitive data-size={props.size ?? "md"} {...rest}>
      <SwitchThumb />
    </SwitchPrimitive>
  )
}

export { Switch }
export type { SwitchProps }
