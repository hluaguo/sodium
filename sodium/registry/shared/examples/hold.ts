import { attrs, applyAttrs, bind } from "@ui-sdk/core/renderer"
import { followHold } from "@/lib/sodium-hold"
import { holdToConfirmPrimitive } from "@/lib/sodium-hold-to-confirm"

export function attachDelete(button: HTMLButtonElement, onDelete: () => void) {
  const control = holdToConfirmPrimitive({ id: "delete", onConfirm: onDelete })
  const root = control.part("root")
  const render = () => {
    applyAttrs(button, attrs(root))
    const text = { idle: "Hold to delete", holding: "Hold to delete", armed: "Press again", confirmed: "Deleted" }
    for (const label of button.children) label.textContent = text[control.get().value]
  }
  render()
  button.dataset.motion = "hold"
  const unfollow = followHold(button)
  const unsubscribe = control.subscribe(render)
  const unbind = bind(root, button)
  return () => {
    unfollow()
    unsubscribe()
    unbind()
    control.destroy()
  }
}
