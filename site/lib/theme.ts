type Theme = "light" | "dark"

export function readTheme(): Theme {
  const set = document.documentElement.dataset.theme
  if (set === "light" || set === "dark") return set
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

export function toggleSiteTheme() {
  const next = readTheme() === "dark" ? "light" : "dark"
  document.documentElement.dataset.theme = next
  document.documentElement.style.colorScheme = next
  try {
    localStorage.setItem("sodium-theme", next)
  } catch {}
  window.dispatchEvent(new CustomEvent("sodium-theme-change", { detail: next }))
}
