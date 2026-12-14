import { attrs, applyAttrs, bind } from "@ui-sdk/core/renderer"
import { statefulButtonPrimitive } from "@/lib/sodium-stateful-button"

export function attachSave(button: HTMLButtonElement, save: () => Promise<void>) {
  const control = statefulButtonPrimitive({ id: "save", onAction: save })
  const root = control.part("root")
  const render = () => {
    applyAttrs(button, attrs(root))
    button.textContent = { idle: "Save", loading: "Saving…", success: "Saved", error: "Retry" }[control.get().value]
  }
  render()
  const unsubscribe = control.subscribe(render)
  const unbind = bind(root, button)
  return () => {
    unsubscribe()
    unbind()
    control.destroy()
  }
}
