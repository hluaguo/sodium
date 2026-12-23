export const storage = {
  read(key: string, fallback = "") {
    try { return localStorage.getItem("sodium-frames/" + key) ?? fallback } catch { return fallback }
  },
  write(key: string, value: string) {
    try { localStorage.setItem("sodium-frames/" + key, value) } catch {}
  },
}
export const savedKey = "sodium-frames/favorites"
export const saved = new Set<string>()
export function loadSaved() {
  saved.clear()
  for (const id of storage.read("favorites").split(",")) if (id) saved.add(id)
}
loadSaved()

export function savePiece(id: string) {
  if (!saved.delete(id)) saved.add(id)
  storage.write("favorites", [...saved].join(","))
  for (const btn of document.querySelectorAll('[data-save="'+id+'"]')) btn.setAttribute("aria-pressed", String(saved.has(id)))
  document.dispatchEvent(new CustomEvent("frames:saved", { detail: id }))
}
