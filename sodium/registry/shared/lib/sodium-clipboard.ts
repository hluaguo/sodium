/** Copy plain text, returning whether the browser accepted the write. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Some embedded or local pages only support copying from a selection.
  }

  if (typeof document === "undefined" || !document.body) return false
  const area = document.createElement("textarea")
  const active = document.activeElement
  const selection = document.getSelection()
  const ranges = Array.from({ length: selection?.rangeCount ?? 0 }, (_, index) =>
    selection!.getRangeAt(index).cloneRange(),
  )
  area.value = text
  area.readOnly = true
  area.style.cssText = "position:fixed;inset:0 auto auto 0;opacity:0;pointer-events:none"
  try {
    document.body.append(area)
    area.select()
    return document.execCommand("copy")
  } catch {
    return false
  } finally {
    area.remove()
    if (active instanceof HTMLElement && active.isConnected) active.focus({ preventScroll: true })
    if (selection && ranges.length) {
      selection.removeAllRanges()
      for (const range of ranges) selection.addRange(range)
    }
  }
}
