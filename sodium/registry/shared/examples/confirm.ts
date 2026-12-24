import { copyText } from "@/lib/sodium-clipboard"
import { confirmSounds } from "@/lib/sodium-confirm"

export function attachCopied(button: HTMLButtonElement, text: string) {
  button.dataset.motion = "confirm"
  const copy = async () => {
    if (!(await copyText(text))) return
    button.setAttribute("data-done", "")
    confirmSounds.done()
  }
  const reset = () => button.removeAttribute("data-done")
  button.addEventListener("click", copy)
  button.addEventListener("pointerleave", reset)
  button.addEventListener("blur", reset)
  return () => {
    button.removeEventListener("click", copy)
    button.removeEventListener("pointerleave", reset)
    button.removeEventListener("blur", reset)
  }
}
