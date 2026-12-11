import { createSignal } from "solid-js"

type Theme = "light" | "dark"

export function readTheme(): Theme {
  const set = document.documentElement.dataset.theme
  if (set === "light" || set === "dark") return set
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

/** The theme in effect, kept current for labels that name the other one. */
const [theme, setTheme] = createSignal<Theme>(readTheme())
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => setTheme(readTheme()))
// Theme Switch demos write `data-theme` directly; keep the docs toggle's label in step.
new MutationObserver(() => setTheme(readTheme())).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["data-theme"],
})
export { theme }

export function toggleSiteTheme() {
  const next = readTheme() === "dark" ? "light" : "dark"
  document.documentElement.dataset.theme = next
  document.documentElement.style.colorScheme = next
  try {
    localStorage.setItem("sodium-theme", next)
  } catch {}
  setTheme(next)
  window.dispatchEvent(new CustomEvent("sodium-theme-change", { detail: next }))
}
