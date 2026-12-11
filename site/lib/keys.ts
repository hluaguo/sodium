const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)

const modLabel = isMac ? "⌘" : "Ctrl "

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null
  return !!el?.closest?.("input, textarea, select, [contenteditable=''], [contenteditable='true']")
}

function demoOwnsKeys(target: EventTarget | null) {
  const el = target as HTMLElement | null
  if (!el?.closest) return false
  return !!el.closest(
    ".stage-demo, .exhibit-demo, .cat-card-stage, .preview, [data-sodium-block], [role=dialog], [role=menu], [role=listbox]",
  )
}

function isSiteShortcut(event: KeyboardEvent) {
  return !event.defaultPrevented && !isTyping(event.target) && !demoOwnsKeys(event.target)
}

export { demoOwnsKeys, isMac, isSiteShortcut, isTyping, modLabel }
