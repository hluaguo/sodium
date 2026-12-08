export type FloatingDockOrientation = "horizontal" | "vertical"

export function moveDockPointer(root: HTMLElement, x: number, y: number, orientation: FloatingDockOrientation) {
  for (const button of root.querySelectorAll<HTMLElement>("[data-sd-dock-item]")) {
    const rect = button.getBoundingClientRect()
    const distance =
      orientation === "vertical" ? Math.abs(y - rect.top - rect.height / 2) : Math.abs(x - rect.left - rect.width / 2)
    const proximity = Math.max(0, 1 - distance / 80)
    button.style.setProperty("--sd-dock-strength", String(proximity))
  }
}

export function clearDockPointer(root: HTMLElement) {
  for (const button of root.querySelectorAll<HTMLElement>("[data-sd-dock-item]"))
    button.style.removeProperty("--sd-dock-strength")
}

export function dockNavigation(
  event: KeyboardEvent | { key: string; preventDefault(): void },
  root: HTMLElement,
  orientation: FloatingDockOrientation,
  index: number,
) {
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-sd-dock-item]"))
  const next = orientation === "vertical" ? "ArrowDown" : "ArrowRight"
  const previous = orientation === "vertical" ? "ArrowUp" : "ArrowLeft"
  const target =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? buttons.length - 1
        : event.key === next
          ? (index + 1) % buttons.length
          : event.key === previous
            ? (index + buttons.length - 1) % buttons.length
            : -1
  if (target < 0) return
  event.preventDefault()
  buttons[target]?.focus()
}
