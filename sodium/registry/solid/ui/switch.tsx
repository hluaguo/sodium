import { omit } from "solid-js"
import { Switch as SwitchPrimitive, SwitchThumb } from "@ui-sdk/solid/switch"
import "./switch.css"

type SwitchProps = Parameters<typeof SwitchPrimitive>[0] & {
  size?: "sm" | "md"
}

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
