import { createSignal, For } from "solid-js"
import { TOKEN_SYSTEMS, TOKEN_SYSTEM_INFO, type TokenSystem } from "./catalog.ts"
import { useSegmentedIndicator } from "./motion"

const KEY = "sodium:token-system"

function stored(): TokenSystem {
  try {
    return localStorage.getItem(KEY) === "tailwind" ? "tailwind" : "css"
  } catch {
    return "css"
  }
}

const [tokenSystem, setSignal] = createSignal<TokenSystem>(stored())
export { tokenSystem }

export function setTokenSystem(next: TokenSystem) {
  setSignal(next)
  try {
    localStorage.setItem(KEY, next)
  } catch {}
}

export function TokenSystemSwitch(props: {
  class?: string
  value?: TokenSystem
  onChange?: (value: TokenSystem) => void
}) {
  const value = () => props.value ?? tokenSystem()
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
      class={["segmented", "token-system-switch", props.class]}
      role="group"
      aria-label="Token system"
      data-agent-hidden
    >
      <span class="nav-indicator segmented-indicator" ref={indicatorEl} aria-hidden="true" />
      <For each={TOKEN_SYSTEMS}>
        {(system) => (
          <button
            type="button"
            aria-pressed={value() === system ? "true" : "false"}
            onClick={() => (props.onChange ?? setTokenSystem)(system)}
          >
            {TOKEN_SYSTEM_INFO[system].label}
          </button>
        )}
      </For>
    </div>
  )
}
