import type { Values } from "../lib/playground-data"
import { Radio, RadioGroup } from "@/components/ui/radio"
import { Toggle, ToggleGroup } from "@/components/ui/toggle"
import { Slider } from "@/components/ui/slider"
import { Checkbox } from "@/components/ui/checkbox"

export function RadioDemo(props: { v: Values }) {
  return (
    <RadioGroup aria-label="Plan" defaultValue="pro" orientation={props.v.orientation} disabled={props.v.disabled}>
      <label>
        <Radio value="hobby" />
        Hobby
      </label>
      <label>
        <Radio value="pro" />
        Pro
      </label>
      <label>
        <Radio value="enterprise" />
        Enterprise
      </label>
    </RadioGroup>
  )
}

export function ToggleDemo(props: { v: Values }) {
  return (
    <ToggleGroup aria-label="Text style" variant={props.v.variant} size={props.v.size} multiple={props.v.multiple}>
      <Toggle value="bold" aria-label="Bold">
        <strong>B</strong>
      </Toggle>
      <Toggle value="italic" aria-label="Italic">
        <em style={{ "font-family": "Georgia, serif" }}>I</em>
      </Toggle>
      <Toggle value="underline" aria-label="Underline">
        <u>U</u>
      </Toggle>
    </ToggleGroup>
  )
}

export function SliderDemo(props: { v: Values }) {
  return (
    <div style={{ width: "min(100%, 20rem)" }}>
      {props.v.range ? (
        <Slider
          label={props.v.label}
          thumbLabels={["Minimum", "Maximum"]}
          defaultValue={[25, 75]}
          showValue={props.v.showValue}
          disabled={props.v.disabled}
        />
      ) : (
        <Slider label={props.v.label} defaultValue={60} showValue={props.v.showValue} disabled={props.v.disabled} />
      )}
    </div>
  )
}

export function CheckboxDemo(props: { v: Values }) {
  return (
    <label>
      <Checkbox checked={props.v.indeterminate ? "indeterminate" : undefined} disabled={props.v.disabled} />
      {props.v.label}
    </label>
  )
}
