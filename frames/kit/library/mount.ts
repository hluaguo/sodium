import { wireCLI } from "./cli.ts"
import { byId, typography } from "./catalog.ts"
import { gallery } from "./gallery.ts"
import { readBrowse } from "./filter.ts"
import { pick as picked, pickWith } from "./ui.ts"
import { place, servedAt } from "./route.ts"

/** Shared by the Sodium site and the standalone, offline kit. */
export function mountLibrary(main: HTMLElement, host: HTMLElement, { base, uiFor, pick }: { base?: string; pick?: Parameters<typeof pickWith>[0]; uiFor?: (id: string) => { title: string; href: string } | undefined } = {}) {
  servedAt(base)
  if (pick) pickWith(pick)
  const lifetime = new AbortController()
  wireCLI(host, lifetime.signal)
  host.addEventListener("click", (e) => {
    const save = (e.target as Element).closest<HTMLElement>("[data-save]")
    if (save) picked.toggle(save.dataset.save!, save)
  }, {signal:lifetime.signal})
  const restore=history.scrollRestoration
  history.scrollRestoration = "manual"
  let active: AbortController | undefined
  let previous: string | undefined
  async function openPage() {
    const { slug, query } = place()
    const piece = byId.get(slug)
    active?.abort()
    active = new AbortController()
    const signal = active.signal
    const back = previous !== undefined
    previous = slug
    if (base === undefined) document.title = (piece?.name ?? (slug === "guide" ? "Quick start" : slug==="films"?"Direct with code":slug==="styles"?"Style index":slug==="make"?"Make a launch video":"Motion library")) + " · Sodium Frames"
    main.replaceChildren()
    host.dataset.page=piece?"piece":slug||"gallery"
    if (piece) {
      const { detail } = await import("./piece.ts")
      await Promise.all([typography,piece.prepare?.()])
      if (!signal.aborted) detail(main, piece, signal, query, uiFor?.(piece.id))
    } else if (slug === "films") {
      const { director } = await import("./director.ts")
      if (!signal.aborted) await director(main,signal,query)
    } else if (slug === "styles") {
      const { styles } = await import("./styles.ts")
      if (!signal.aborted) await styles(main,signal,query)
    } else if (slug === "make") {
      const { make } = await import("./make.ts")
      if (!signal.aborted) await make(main,signal,query)
    } else if (slug === "guide") {
      const { guide } = await import("./guide.ts")
      if (!signal.aborted) guide(main,signal)
    } else {
      readBrowse(query)
      gallery(main,signal,back)
      return
    }
    if (signal.aborted) return
    window.scrollTo({top:0,behavior:"instant"})
    main.focus({preventScroll:true})
  }
  if (base === undefined) {
    window.addEventListener("hashchange", () => void openPage(), {signal:lifetime.signal})
    void openPage()
  }
  const close = () => {
    lifetime.abort()
    active?.abort()
    history.scrollRestoration = restore
    for (const dialog of host.querySelectorAll("dialog[open]")) (dialog as HTMLDialogElement).close()
    main.replaceChildren()
  }
  return { open: () => void openPage(), close }
}
