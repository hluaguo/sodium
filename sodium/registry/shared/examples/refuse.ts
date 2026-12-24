import { refuse, refuseSounds } from "@/lib/sodium-refuse"

export function attachCode(form: HTMLFormElement, input: HTMLInputElement, message: HTMLElement) {
  input.dataset.motion = "refuse"
  const check = (event: Event) => {
    event.preventDefault()
    const right = input.value === "2468"
    input.setAttribute("aria-invalid", String(!right))
    message.textContent = right ? "Unlocked" : "Wrong code. Try 2468."
    if (right) refuseSounds.right()
    else {
      refuseSounds.wrong()
      refuse(input)
    }
  }
  form.addEventListener("submit", check)
  return () => form.removeEventListener("submit", check)
}
