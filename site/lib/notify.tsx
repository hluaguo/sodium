import { onSettled } from "solid-js"
import { createToaster, Toaster } from "@/components/ui/toast"
import { REPOSITORY } from "./repository"
import { copyText } from "./clipboard"
import { isSiteShortcut, modLabel } from "./keys"

const toaster = createToaster({ duration: 5000 })

let latest: { id: string; undo: () => void } | null = null

function notify(title: string, options: { description?: string; error?: boolean } = {}) {
  const show = options.error ? toaster.error : toaster
  return show(title, { description: options.description })
}

const starInviteKey = "sodium:star-invite"

export function dismissStarInvite() {
  try {
    localStorage.setItem(starInviteKey, "seen")
  } catch {}
}

export function inviteStar(id?: string) {
  try {
    if (localStorage.getItem(starInviteKey)) return
    localStorage.setItem(starInviteKey, "seen")
  } catch {
    return
  }
  const action = { label: "Star on GitHub", onAction: () => window.open(REPOSITORY, "_blank", "noopener") }
  if (id) toaster.update(id, { action })
  else toaster("Help others discover Sodium", { action })
}

function notifyCopy(text: string, title: string, onCopied?: (id: string) => void) {
  const id = toaster(title)
  void copyText(text).then((ok) => {
    if (ok) onCopied?.(id)
    else
      toaster.update(id, {
        title: "Couldn't copy",
        description: "The browser blocked the clipboard. Try again, or copy from the code panel.",
        type: "error",
      })
  })
  return id
}

function notifyUndoable(title: string, undo: () => void, options: { description?: string } = {}) {
  const run = () => {
    if (latest?.id === id) latest = null
    undo()
  }
  const id = toaster(title, {
    description: options.description,
    action: { label: `Undo  ${modLabel}Z`, onAction: run },
    onDismiss: () => {
      if (latest?.id === id) latest = null
    },
  })
  latest = { id, undo: run }
  return id
}

function undoLatest() {
  if (!latest) return false
  const { id, undo } = latest
  undo()
  toaster.dismiss(id)
  return true
}

function SiteToaster() {
  onSettled(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return
      if (event.key.toLowerCase() !== "z" || !latest || !isSiteShortcut(event)) return
      event.preventDefault()
      undoLatest()
    }
    addEventListener("keydown", onKey)
    return () => {
      removeEventListener("keydown", onKey)
      toaster.dismiss()
    }
  })
  return <Toaster toaster={toaster} side="top" aria-label="Site notifications" data-agent-hidden class="site-toaster" />
}

export { notify, notifyCopy, notifyUndoable, SiteToaster, undoLatest }
