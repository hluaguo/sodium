import { omit } from "solid-js"
import { Radio as RadioPrimitive, RadioGroup as RadioGroupPrimitive, RadioIndicator } from "@ui-sdk/solid/radio"
import "./radio.css"

function Radio(props: Parameters<typeof RadioPrimitive>[0]) {
  const rest = omit(props, "children")
  return (
    <RadioPrimitive {...rest}>
      <RadioIndicator keepMounted />
    </RadioPrimitive>
  )
}

function RadioGroup(props: Parameters<typeof RadioGroupPrimitive>[0] & { orientation?: "vertical" | "horizontal" }) {
  const rest = omit(props, "orientation")
  return <RadioGroupPrimitive data-orientation={props.orientation ?? "vertical"} {...rest} />
}

export { Radio, RadioGroup }
