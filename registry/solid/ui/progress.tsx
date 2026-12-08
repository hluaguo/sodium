import { omit, Show } from "solid-js"
import {
  Progress as ProgressPrimitive,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@ui-sdk/solid/progress"
import "./progress.css"

type ProgressProps = Parameters<typeof ProgressPrimitive>[0] & {
  /** Visible label. Also names the bar for screen readers and agents. */
  label?: string
  /** Show the value, like "40%". */
  showValue?: boolean
}

/** A bar for a task's progress. `value={null}` shows it as under way with no known end. */
function Progress(props: ProgressProps) {
  const rest = omit(props, "label", "showValue", "children")
  return (
    <ProgressPrimitive {...rest}>
      <Show when={props.label || props.showValue}>
        <div data-sd-progress-head>
          <Show when={props.label}>
            <ProgressLabel>{props.label}</ProgressLabel>
          </Show>
          <Show when={props.showValue}>
            <ProgressValue />
          </Show>
        </div>
      </Show>
      <ProgressTrack>
        <ProgressIndicator />
      </ProgressTrack>
    </ProgressPrimitive>
  )
}

export { Progress }
export type { ProgressProps }
