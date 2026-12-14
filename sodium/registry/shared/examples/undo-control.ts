import { attrs, applyAttrs, bind } from "@ui-sdk/core/renderer"
import { fuseUndoPrimitive } from "@/lib/sodium-fuse-undo-button"

export function attachArchive(
  container: HTMLElement,
  button: HTMLButtonElement,
  confirm: HTMLButtonElement,
  onCommit: () => void,
) {
  const control = fuseUndoPrimitive({ id: "archive", duration: 5000, onCommit })
  const root = control.part("root")
  const trigger = control.part("trigger")
  const commit = control.part("confirmButton")
  const render = () => {
    applyAttrs(container, attrs(root))
    applyAttrs(button, attrs(trigger))
    applyAttrs(confirm, attrs(commit))
    const state = control.get().value
    button.textContent = { idle: "Archive", armed: "Undo", committed: "Archived" }[state]
    confirm.hidden = state !== "armed"
    confirm.textContent = "Archive now"
  }
  render()
  const cleanup = [control.subscribe(render), bind(root, container), bind(trigger, button), bind(commit, confirm)]
  return () => {
    for (const dispose of cleanup) dispose()
    control.destroy()
  }
}
