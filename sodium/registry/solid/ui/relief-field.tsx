import { onSettled } from "solid-js"
import type { JSX } from "@solidjs/web"
import { mountRelief } from "@/lib/sodium-relief-field"
import "./relief-field.css"

export type ReliefFieldProps = {
  light?: "left" | "right"
  label?: string
  style?: JSX.CSSProperties
  children?: JSX.Element
}

export function ReliefField(props: ReliefFieldProps) {
  let root!: HTMLDivElement
  onSettled(() => mountRelief(root))
  return (
    <div ref={root} data-slot="relief-field" data-light={props.light ?? "left"} style={props.style}>
      <div data-sd-relief-surface="" role="img" aria-label={props.label ?? "Sculpted paper relief"}>
        <div data-sd-relief-exposure="left">
          <canvas data-sd-relief-plate="" aria-hidden="true" />
        </div>
        <div data-sd-relief-exposure="right">
          <canvas data-sd-relief-plate="" aria-hidden="true" />
        </div>
      </div>
      <div data-sd-relief-content="">{props.children}</div>
    </div>
  )
}
