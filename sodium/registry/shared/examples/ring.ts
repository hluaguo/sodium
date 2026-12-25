import { createRing, ringSounds } from "@/lib/sodium-ring"

export function attachTimer(button: HTMLButtonElement, label: HTMLElement, status: HTMLElement, ms: number) {
  button.dataset.motion = "ring"
  let state: "ready" | "running" | "paused" = "ready"
  const timer = createRing(button, ms, () => {
    ringSounds.ring()
    show("ready")
    status.textContent = "Tea is ready"
  })
  const show = (next: typeof state) => {
    state = next
    label.textContent = { ready: "Start", running: "Pause", paused: "Resume" }[next]
    status.textContent = { ready: "Three seconds of tea", running: "Steeping", paused: "Paused" }[next]
  }
  const press = () => {
    if (state === "ready") timer.start()
    else if (state === "running") timer.pause()
    else timer.resume()
    show(state === "running" ? "paused" : "running")
  }
  show("ready")
  button.addEventListener("click", press)
  return () => {
    button.removeEventListener("click", press)
    timer.stop()
  }
}
