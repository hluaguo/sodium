import { createSignal, For } from "solid-js"
import { FRAMEWORK_INFO, FRAMEWORKS, type Framework } from "@registry/registry"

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
  return (
    <div class={["segmented", "framework-switch", props.class]} role="group" aria-label="Code framework" data-agent-hidden>
      <For each={FRAMEWORKS}>
        {(fw) => (
          <button aria-pressed={framework() === fw ? "true" : "false"} onClick={() => setFramework(fw)}>
            {FRAMEWORK_INFO[fw].label}
          </button>
        )}
      </For>
    </div>
  )
}

export { framework, FrameworkSwitch, setFramework }
