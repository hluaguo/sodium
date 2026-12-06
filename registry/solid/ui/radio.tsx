import { omit } from "solid-js"
import { Radio as RadioPrimitive, RadioGroup as RadioGroupPrimitive, RadioIndicator } from "@ui-sdk/solid/radio"
import "./radio.css"

/** One option in a `RadioGroup`, with its dot built in. Label it by wrapping it in a `<label>`. */
function Radio(props: Parameters<typeof RadioPrimitive>[0]) {
  const rest = omit(props, "children")
  return (
    <RadioPrimitive {...rest}>
      <RadioIndicator keepMounted />
    </RadioPrimitive>
  )
}

/** Holds the radios. Arrow keys move between them in either direction. */
function RadioGroup(props: Parameters<typeof RadioGroupPrimitive>[0] & { orientation?: "vertical" | "horizontal" }) {
  const rest = omit(props, "orientation")
  return <RadioGroupPrimitive data-orientation={props.orientation ?? "vertical"} {...rest} />
}

export { Radio, RadioGroup }
