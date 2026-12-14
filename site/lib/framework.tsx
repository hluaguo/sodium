import { createSignal, For } from "solid-js"
import { FRAMEWORK_INFO, FRAMEWORKS, type Framework } from "./catalog.ts"
import { useSegmentedIndicator } from "./motion"
import { FrameworkIcon } from "./icons"

const KEY = "sodium:framework"

function stored(): Framework {
  try {
    return localStorage.getItem(KEY) === "solid" ? "solid" : "react"
  } catch {
    return "react"
  }
}

const [framework, setSignal] = createSignal<Framework>(stored())

function setFramework(next: Framework) {
  setSignal(next)
  try {
    localStorage.setItem(KEY, next)
  } catch {}
}

function FrameworkSwitch(props: { class?: string; value?: Framework; onChange?: (value: Framework) => void }) {
  const value = () => props.value ?? framework()
  let groupEl: HTMLDivElement | undefined
  let indicatorEl: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => groupEl,
    () => indicatorEl,
    value,
  )
  return (
    <div
      ref={groupEl}
      class={["segmented", "framework-switch", props.class]}
      role="group"
      aria-label="Code framework"
      data-agent-hidden
    >
      <span class="nav-indicator segmented-indicator" ref={indicatorEl} aria-hidden="true" />
      <For each={FRAMEWORKS}>
        {(fw) => (
          <button
            type="button"
            aria-label={FRAMEWORK_INFO[fw].label}
            title={FRAMEWORK_INFO[fw].label}
            aria-pressed={value() === fw ? "true" : "false"}
            onClick={() => (props.onChange ?? setFramework)(fw)}
          >
            <FrameworkIcon framework={fw} />
            <span>{FRAMEWORK_INFO[fw].label}</span>
          </button>
        )}
      </For>
    </div>
  )
}

export { framework, FrameworkSwitch, setFramework }
