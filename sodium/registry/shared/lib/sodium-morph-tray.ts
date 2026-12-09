export type MorphTrayItem = {
  label: string
  /** The ID of the view this row opens. */
  view: string
}

export type MorphTrayAction = {
  id: string
  label: string
  detail?: string
  /** Text announced after the action completes. */
  status?: string
}

export type MorphTrayView = {
  id: string
  title: string
  description?: string
  /** Parent used when opening a nested view directly. */
  parent?: string
  tone?: "default" | "danger"
  items?: MorphTrayItem[]
  confirmAction?: MorphTrayAction
}

export type MorphTrayProps = {
  views: MorphTrayView[]
  defaultView?: string
  view?: string
  onViewChange?: (id: string) => void
  onComplete?: (actionId: string, detail?: string) => void
}

/** Keep the actual route through shared views. For a direct entry, follow its declared parents. */
export function trayPath(views: MorphTrayView[], requested?: string, previous: string[] = []): string[] {
  if (!views.length) return previous.length ? [] : previous
  const root = views.find((view) => view.id === "menu") ?? views[0]
  const target = views.find((view) => view.id === requested) ?? root

  if (previous[0] === root.id && previous.every((id) => views.some((view) => view.id === id))) {
    const index = previous.indexOf(target.id)
    if (index === previous.length - 1) return previous
    if (index >= 0) return previous.slice(0, index + 1)
    const current = views.find((view) => view.id === previous.at(-1))
    if (current?.items?.some((item) => item.view === target.id)) return [...previous, target.id]
  }

  const path: string[] = []
  let next: MorphTrayView | undefined = target
  while (next && next.id !== root.id && !path.includes(next.id)) {
    path.unshift(next.id)
    const parent: string | undefined = next.parent
    next = views.find((view) => view.id === parent)
  }
  return [root.id, ...path]
}

/** Animate only the tray surface; the active panel and its hit targets lay out naturally. */
export function trackTraySurface(tray: HTMLElement) {
  const surface = tray.querySelector<HTMLElement>("[data-sd-tray-surface]")
  if (!surface) return
  const preference = matchMedia("(prefers-reduced-motion: reduce)")
  let height = surface.offsetHeight
  let width = surface.offsetWidth
  let animation: Animation | undefined
  const observer = new ResizeObserver(() => {
    const nextHeight = surface.offsetHeight
    const nextWidth = surface.offsetWidth
    if (nextHeight === height && nextWidth === width) return
    const style = getComputedStyle(surface)
    const scale = new DOMMatrixReadOnly(style.transform === "none" ? undefined : style.transform).m22
    animation?.cancel()
    if (nextWidth === width && nextHeight && height && !preference.matches) {
      const token = style.getPropertyValue("--sd-duration-slow").trim()
      const duration = Number.parseFloat(token) * (token.endsWith("ms") ? 1 : 1000)
      animation = surface.animate(
        [{ transform: `scaleY(${(height * scale) / nextHeight})` }, { transform: "scaleY(1)" }],
        {
          duration: Number.isFinite(duration) ? duration : 300,
          easing: style.getPropertyValue("--sd-ease").trim() || "ease-out",
        },
      )
    }
    height = nextHeight
    width = nextWidth
  })
  observer.observe(surface)
  const cancel = () => animation?.cancel()
  preference.addEventListener("change", cancel)
  return () => {
    observer.disconnect()
    cancel()
    preference.removeEventListener("change", cancel)
  }
}
