import { attrs, applyAttrs, bind } from "@ui-sdk/core/renderer"
import { holdToConfirmPrimitive } from "@/lib/sodium-hold-to-confirm"

export function attachHold(button: HTMLButtonElement, onConfirm: () => void) {
  const control = holdToConfirmPrimitive({ id: "hold", onConfirm })
  const root = control.part("root")
  const render = () => {
    applyAttrs(button, attrs(root))
    button.textContent = {
      idle: "Hold to archive",
      holding: "Keep holding",
      armed: "Press again",
      confirmed: "Archived",
    }[control.get().value]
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
