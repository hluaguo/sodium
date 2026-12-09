"use client"
import { createParts } from "@ui-sdk/react/primitive"
import { rotationDialPrimitive, type RotationDialProps } from "@/lib/sodium-rotation-dial"
import "./rotation-dial.css"

export type { RotationDialProps }
const { Root } = createParts(rotationDialPrimitive, { root: "div" })

export function RotationDial(props: RotationDialProps) {
  return (
    <Root
      aria-label={props.label ?? "Rotation"}
      value={props.value}
      defaultValue={props.defaultValue}
      disabled={props.disabled}
      onValueChange={props.onValueChange}
    >
      {(state) => (
        <>
          <span aria-hidden="true" data-sd-dial-face="" style={{ transform: `rotate(${state.value}deg)` }} />
          <span aria-hidden="true">{state.value}°</span>
        </>
      )}
    </Root>
  )
}
