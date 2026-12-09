/** Keyboard context shared by the site's global shortcuts. */

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)

/** How the platform's command key reads in hints: ⌘ on Apple, Ctrl elsewhere. */
const modLabel = isMac ? "⌘" : "Ctrl "

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null
  return !!el?.closest?.("input, textarea, select, [contenteditable=''], [contenteditable='true']")
}

/**
 * Live demos own their keys (sliders, grids, editors), and so do open overlays.
 * Site shortcuts only fire from the page around them.
 */
function demoOwnsKeys(target: EventTarget | null) {
  const el = target as HTMLElement | null
  if (!el?.closest) return false
  return !!el.closest(
    ".stage-demo, .exhibit-demo, .cat-card-stage, .preview, [data-sodium-block], [role=dialog], [role=menu], [role=listbox]",
  )
}

/** A plain key press the site may treat as a shortcut. */
function isSiteShortcut(event: KeyboardEvent) {
  return !event.defaultPrevented && !isTyping(event.target) && !demoOwnsKeys(event.target)
}

export { demoOwnsKeys, isMac, isSiteShortcut, isTyping, modLabel }
