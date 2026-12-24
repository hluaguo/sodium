import { onSettled } from "solid-js"

export function focusPanel(panel: () => HTMLElement) {
  onSettled(() => {
    const target = panel().querySelector<HTMLElement>('[aria-current="page"]') ?? panel().querySelector("a, button")
    ;(target as HTMLElement | null)?.focus({ preventScroll: true })
  })
}
