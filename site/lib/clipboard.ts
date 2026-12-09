/**
 * Copies text, falling back to a hidden textarea where the async clipboard is
 * missing or refused (insecure origins, embedded frames). Resolves whether it worked.
 */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall through to the legacy path below.
  }
  try {
    const area = document.createElement("textarea")
    area.value = text
    area.setAttribute("readonly", "")
    area.style.cssText = "position:fixed;inset:0 auto auto 0;opacity:0;pointer-events:none"
    const active = document.activeElement as HTMLElement | null
    document.body.append(area)
    area.select()
    const ok = document.execCommand("copy")
    area.remove()
    active?.focus({ preventScroll: true })
    return ok
  } catch {
    return false
  }
}

export { copyText }
