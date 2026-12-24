import { prefersReducedMotion } from "./motion"
import { theme, toggleSiteTheme } from "./theme"

export function ThemeToggle() {
  function revealTheme(button: HTMLButtonElement) {
    if (
      prefersReducedMotion() ||
      !document.startViewTransition ||
      !CSS.supports("selector(:active-view-transition-type(theme))")
    ) {
      toggleSiteTheme()
      return
    }

    const { left, top, width, height } = button.getBoundingClientRect()
    const x = left + width / 2
    const y = top + height / 2
    const transition = document.startViewTransition(() => {
      document.documentElement.style.setProperty("--theme-origin", `${x}px ${y}px`)
      transition.types.add("theme")
      toggleSiteTheme()
    })
  }

  return (
    <button
      class="theme-toggle"
      onClick={(event) => revealTheme(event.currentTarget)}
      aria-label={theme() === "dark" ? "Use light theme" : "Use dark theme"}
    >
      <span class="theme-toggle-icon">
        <svg
          data-visible={theme() === "light" ? "true" : "false"}
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          aria-hidden="true"
        >
          <path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7Z" stroke-linejoin="round" />
        </svg>
        <svg
          data-visible={theme() === "dark" ? "true" : "false"}
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <circle cx="8" cy="8" r="3" />
          <path d="M8 1.5v1.5m0 10v1.5M1.5 8H3m10 0h1.5M3.4 3.4l1 1m7.2 7.2 1 1m0-9.2-1 1m-7.2 7.2-1 1" />
        </svg>
      </span>
      {theme() === "dark" ? "Light theme" : "Dark theme"}
    </button>
  )
}
