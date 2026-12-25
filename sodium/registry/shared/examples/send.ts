import { send, sendSounds } from "@/lib/sodium-send"

export function attachComposer(form: HTMLFormElement, input: HTMLInputElement, thread: HTMLElement) {
  const submit = (event: Event) => {
    event.preventDefault()
    const text = input.value.trim()
    if (!text) return
    sendSounds.away()
    send(input, thread, () => {
      const bubble = document.createElement("li")
      bubble.dataset.motion = "send"
      bubble.textContent = text
      thread.append(bubble)
      return bubble
    })
    input.value = ""
    input.focus()
  }
  form.addEventListener("submit", submit)
  return () => form.removeEventListener("submit", submit)
}
