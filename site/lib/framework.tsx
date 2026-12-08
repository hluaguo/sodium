import { createSignal, For } from "solid-js"
import { FRAMEWORK_INFO, FRAMEWORKS, type Framework } from "@registry/registry"
import { useSegmentedIndicator } from "./motion"
import { FrameworkIcon } from "./icons"

/**
 * Which framework the docs show code for. One choice for the whole site,
 * remembered per browser. React by default.
 */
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
  } catch {
    // Private mode or blocked storage: the choice lasts for this page view.
  }
}

function FrameworkSwitch(props: { class?: string }) {
  let groupEl: HTMLDivElement | undefined
  let indicatorEl: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => groupEl,
    () => indicatorEl,
    () => framework(),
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
          <button type="button" aria-pressed={framework() === fw ? "true" : "false"} onClick={() => setFramework(fw)}>
            <FrameworkIcon framework={fw} />
            {FRAMEWORK_INFO[fw].label}
          </button>
        )}
      </For>
    </div>
  )
}

export { framework, FrameworkSwitch, setFramework }
