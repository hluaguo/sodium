import { attrs, applyAttrs, bind } from "@ui-sdk/core/renderer"
import { copyButtonPrimitive } from "@/lib/sodium-copy-button"

export function attachCopy(button: HTMLButtonElement, text: string) {
  const control = copyButtonPrimitive({ id: "copy", text })
  const root = control.part("root")
  const render = () => {
    applyAttrs(button, attrs(root))
    button.textContent = { idle: "Copy link", copied: "Copied", error: "Retry copy" }[control.get().value]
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
