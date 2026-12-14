import { stickToBottom } from "@/lib/sodium-stick-to-bottom"

export function followLog(viewport: HTMLElement, log: HTMLElement, jump: HTMLButtonElement) {
  jump.hidden = true
  const feed = stickToBottom(viewport, log, (pinned) => {
    jump.hidden = pinned
  })
  const resume = () => feed.scrollToBottom()
  jump.addEventListener("click", resume)
  return () => {
    jump.removeEventListener("click", resume)
    feed.destroy()
  }
}
