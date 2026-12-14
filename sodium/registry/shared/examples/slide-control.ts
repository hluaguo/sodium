import { attrs, applyAttrs, bind } from "@ui-sdk/core/renderer"
import { slideToConfirmPrimitive } from "@/lib/sodium-slide-to-confirm"

export function attachSlide(rail: HTMLElement, update: (percent: number) => void, onConfirm: () => void) {
  const control = slideToConfirmPrimitive({ id: "slide", threshold: 85, onConfirm })
  const root = control.part("root")
  const render = () => {
    applyAttrs(rail, attrs(root))
    update(control.get().value)
  }
  render()
  const unsubscribe = control.subscribe(render)
  const unbind = bind(root, rail)
  return () => {
    unsubscribe()
    unbind()
    control.destroy()
  }
}
