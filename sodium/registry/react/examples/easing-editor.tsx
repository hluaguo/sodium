"use client"
import { EasingEditor } from "@/components/ui/easing-editor"

export function Example(props: { disabled?: boolean; showValue?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%, 24rem)" }}>
      <EasingEditor
        label="Easing"
        defaultValue={[0.24, 0.08, 0.16, 1.28]}
        disabled={props.disabled}
        showValue={props.showValue}
      />
    </div>
  )
}
