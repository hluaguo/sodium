import { createColorScheme } from "@/lib/sodium-color-scheme"

export function attachThemeToggle(button: HTMLButtonElement) {
  const theme = createColorScheme({
    storageKey: "app-theme",
    onChange: (_, resolved) => button.setAttribute("aria-pressed", String(resolved === "dark")),
  })
  const toggle = () => theme.set(theme.resolved() === "dark" ? "light" : "dark")
  button.addEventListener("click", toggle)
  return () => {
    button.removeEventListener("click", toggle)
    theme.destroy()
  }
}
