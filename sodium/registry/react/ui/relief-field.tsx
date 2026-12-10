"use client"
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"
import { mountRelief } from "@/lib/sodium-relief-field"
import "./relief-field.css"

export type ReliefFieldProps = {
  light?: "left" | "right"
  label?: string
  style?: CSSProperties & { [key: `--${string}`]: string | number | undefined }
  children?: ReactNode
}

export function ReliefField(props: ReliefFieldProps) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => (root.current ? mountRelief(root.current) : undefined), [])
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
