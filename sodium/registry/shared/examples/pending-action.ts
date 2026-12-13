import { createPendingAction } from "@/lib/sodium-pending-action"

export function saveAction(button: HTMLButtonElement, status: HTMLElement, save: () => Promise<void>) {
  const run = createPendingAction(
    (pending) => {
      button.disabled = pending
    },
    (message) => {
      status.textContent = message
    },
  )
  return () => run(save)
}
