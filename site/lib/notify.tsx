import { createSignal, lazy, Loading, onSettled, Show } from "solid-js"
import { REPOSITORY } from "./repository"
import { copyText } from "./clipboard"
import { isSiteShortcut, modLabel } from "./keys"

type ToasterModule = typeof import("./toaster-host")
type ToasterApi = ToasterModule["siteToaster"]

const ToasterHost = lazy(() => import("./toaster-host"))
const [mounted, setMounted] = createSignal(false)
let modulePromise: Promise<ToasterModule> | undefined
let resolvedToaster: ToasterApi | undefined
let tokenCounter = 0
const idMap = new Map<string, string>()

function loadToaster(): Promise<ToasterApi> {
  setMounted(true)
  if (resolvedToaster) return Promise.resolve(resolvedToaster)
  modulePromise ??= import("./toaster-host").then((mod) => {
    resolvedToaster = mod.siteToaster
    return mod
  })
  return modulePromise.then((mod) => mod.siteToaster)
}

function enqueue(run: (toaster: ToasterApi) => void) {
  if (resolvedToaster) run(resolvedToaster)
  else void loadToaster().then(run)
}

let latest: { id: string; undo: () => void } | null = null

function notify(title: string, options: { description?: string; error?: boolean } = {}) {
  const token = `toast-${++tokenCounter}`
  enqueue((toaster) => {
    const show = options.error ? toaster.error : toaster
    idMap.set(token, show(title, { description: options.description }))
  })
  return token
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
  enqueue((toaster) => {
    const target = id ? (idMap.get(id) ?? id) : undefined
    if (target) toaster.update(target, { action })
    else toaster("Help others discover Sodium", { action })
  })
}

function notifyCopy(text: string, title: string, onCopied?: (id: string) => void) {
  const token = `toast-${++tokenCounter}`
  enqueue((toaster) => {
    idMap.set(token, toaster(title))
  })
  void copyText(text).then((ok) => {
    if (ok) onCopied?.(token)
    else
      enqueue((toaster) => {
        const target = idMap.get(token)
        if (target)
          toaster.update(target, {
            title: "Couldn't copy",
            description: "The browser blocked the clipboard. Try again, or copy from the code panel.",
            type: "error",
          })
      })
  })
  return token
}

function notifyUndoable(title: string, undo: () => void, options: { description?: string } = {}) {
  const token = `toast-${++tokenCounter}`
  const run = () => {
    if (latest?.id === token) latest = null
    undo()
  }
  latest = { id: token, undo: run }
  enqueue((toaster) => {
    idMap.set(
      token,
      toaster(title, {
        description: options.description,
        action: { label: `Undo  ${modLabel}Z`, onAction: run },
        onDismiss: () => {
          if (latest?.id === token) latest = null
        },
      }),
    )
  })
  return token
}

function undoLatest() {
  if (!latest) return false
  const { id, undo } = latest
  undo()
  enqueue((toaster) => {
    const target = idMap.get(id)
    if (target) toaster.dismiss(target)
  })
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
    }
  })
  return (
    <Show when={mounted()}>
      <Loading>
        <ToasterHost />
      </Loading>
    </Show>
  )
}

export { notify, notifyCopy, notifyUndoable, SiteToaster, undoLatest }
