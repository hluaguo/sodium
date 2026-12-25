import { reply, replySounds, startTyping } from "@/lib/sodium-reply"

export function attachQuestion(
  button: HTMLButtonElement,
  thread: HTMLElement,
  answer: (bubble: HTMLElement) => Promise<string>,
) {
  const ask = async () => {
    if (thread.querySelector("[data-typing]")) return
    const bubble = document.createElement("li")
    bubble.dataset.motion = "reply"
    startTyping(bubble)
    thread.append(bubble)
    replySounds.typing()
    const text = await answer(bubble)
    if (!bubble.isConnected) return
    replySounds.here()
    reply(bubble, text)
  }
  button.addEventListener("click", ask)
  return () => button.removeEventListener("click", ask)
}
