import { createSignal, onSettled } from "solid-js"

const KEY = "sodium:component-bookmarks"

function readBookmarks() {
  try {
    const names: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    if (Array.isArray(names)) return new Set(names.filter((name): name is string => typeof name === "string"))
  } catch {}
  return new Set<string>()
}

function moveFocus(trigger: HTMLElement) {
  if (trigger !== document.activeElement) return
  const catalog = trigger.closest(".catalog")
  if (!catalog) return
  const controls = [...catalog.querySelectorAll<HTMLElement>("[data-catalog-bookmark]")]
  const index = controls.indexOf(trigger)
  const next =
    controls[index + 1] ??
    controls[index - 1] ??
    catalog.querySelector<HTMLElement>(".showcase-filter[aria-pressed=true]")
  next?.focus()
}

export function useComponentBookmarks(savedOnly: () => boolean) {
  const [saved, setSaved] = createSignal(readBookmarks())
  const [unfolding, setUnfolding] = createSignal<string[]>([])
  onSettled(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === KEY || event.key === null) setSaved(readBookmarks())
    }
    window.addEventListener("storage", sync)
    return () => window.removeEventListener("storage", sync)
  })

  const toggle = (name: string, pressed: boolean, target?: EventTarget | null) => {
    const next = new Set(saved())
    if (pressed) next.add(name)
    else next.delete(name)
    const trigger = target instanceof Element && target.closest<HTMLElement>("[data-catalog-bookmark]")
    if (!pressed && savedOnly() && trigger) {
      setUnfolding((names) => [...names, name])
      requestAnimationFrame(async () => {
        const animations = trigger.getAnimations({ subtree: true })
        await Promise.allSettled(animations.map((animation) => animation.finished))
        const remaining = setUnfolding((names) => names.toSpliced(names.indexOf(name), 1))
        if (!saved().has(name) && !remaining.includes(name)) moveFocus(trigger)
      })
    }
    setSaved(next)
    try {
      localStorage.setItem(KEY, JSON.stringify([...next]))
    } catch {}
  }

  return {
    pressed: (name: string) => saved().has(name),
    includes: (name: string) => saved().has(name) || unfolding().includes(name),
    toggle,
  }
}
