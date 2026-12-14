import { attrs, applyAttrs, bind } from "@ui-sdk/core/renderer"
import { rotationDialPrimitive } from "@/lib/sodium-rotation-dial"

export function attachAngle(dial: HTMLElement, output: HTMLOutputElement) {
  const control = rotationDialPrimitive({ id: "angle", defaultValue: 45 })
  const root = control.part("root")
  const render = () => {
    applyAttrs(dial, attrs(root))
    dial.style.setProperty("--angle", control.get().value + "deg")
    output.value = control.get().value + "°"
  }
  render()
  const unsubscribe = control.subscribe(render)
  const unbind = bind(root, dial)
  return () => {
    unsubscribe()
    unbind()
    control.destroy()
  }
}
