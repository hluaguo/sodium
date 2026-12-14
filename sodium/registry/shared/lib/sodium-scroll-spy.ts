export type ScrollSpyOptions = {
  offset?: number
  root?: HTMLElement | null
}

const reduced = (win: Window) => win.matchMedia("(prefers-reduced-motion: reduce)").matches
const busy = new WeakMap<object, () => void>()

export function scrollParent(el: Element | null | undefined): HTMLElement | null {
  for (let node = el?.parentElement; node; node = node.parentElement) {
    if (node === node.ownerDocument.body || node === node.ownerDocument.documentElement) return null
    const overflow = getComputedStyle(node).overflowY
    if (
      (overflow === "auto" || overflow === "scroll" || overflow === "overlay") &&
      node.scrollHeight > node.clientHeight
    )
      return node
  }
  return null
}

const scaleOf = (root: HTMLElement | null) => {
  if (!root || !root.offsetHeight) return 1
  return root.getBoundingClientRect().height / root.offsetHeight || 1
}

function sectionsFor(ids: readonly string[], doc: Document) {
  return ids.map((id) => doc.getElementById(id)).filter((el): el is HTMLElement => !!el)
}

export function activeSection(ids: readonly string[], options: ScrollSpyOptions & { document?: Document } = {}) {
  const doc = options.document ?? options.root?.ownerDocument ?? document
  const sections = sectionsFor(ids, doc)
  if (!sections.length) return ids[0] ?? ""
  const root = options.root === undefined ? scrollParent(sections[0]) : options.root
  const win = doc.defaultView ?? window
  const top = root ? root.getBoundingClientRect().top : 0
  const height = root ? root.clientHeight : win.innerHeight
  const scroller = root ?? doc.scrollingElement ?? doc.documentElement
  if (scroller.scrollTop > 0 && Math.ceil(scroller.scrollTop + scroller.clientHeight) >= scroller.scrollHeight - 1)
    return sections[sections.length - 1].id
  const line = top + height * scaleOf(root) * (options.offset ?? 0.25)
  let active = sections[0].id
  for (const section of sections) if (section.getBoundingClientRect().top <= line + 1) active = section.id
  return active
}

export function scrollSpy(
  ids: readonly string[],
  onChange: (id: string) => void,
  options: ScrollSpyOptions & { document?: Document; onProgress?: (percent: number) => void } = {},
) {
  const doc = options.document ?? options.root?.ownerDocument ?? document
  const win = doc.defaultView ?? window
  const root = options.root === undefined ? scrollParent(sectionsFor(ids, doc)[0]) : options.root
  const target: HTMLElement | Window = root ?? win
  let current: string | undefined
  let percent: number | undefined
  let frame = 0
  const read = () => {
    frame = 0
    if (options.onProgress) {
      const scroller = root ?? doc.scrollingElement ?? doc.documentElement
      const range = scroller.scrollHeight - scroller.clientHeight
      const next = range > 0 ? Math.round(Math.min(1, Math.max(0, scroller.scrollTop / range)) * 100) : 0
      if (percent !== next) {
        percent = next
        options.onProgress(next)
      }
    }
    if (!options.onProgress && busy.has(target)) return
    const next = activeSection(ids, { ...options, root, document: doc })
    if (next === current) return
    current = next
    onChange(next)
  }
  const queue = () => {
    if (!frame) frame = win.requestAnimationFrame(read)
  }
  const resize = new ResizeObserver(queue)
  resize.observe(root ?? doc.documentElement)
  if (options.onProgress) for (const section of sectionsFor(ids, doc)) resize.observe(section)
  target.addEventListener("scroll", queue, { passive: true })
  target.addEventListener("scrollend", queue)
  read()
  return () => {
    win.cancelAnimationFrame(frame)
    resize.disconnect()
    target.removeEventListener("scroll", queue)
    target.removeEventListener("scrollend", queue)
  }
}

export function scrollToSection(id: string, options: ScrollSpyOptions & { document?: Document; focus?: boolean } = {}) {
  const doc = options.document ?? options.root?.ownerDocument ?? document
  const win = doc.defaultView ?? window
  const section = doc.getElementById(id)
  if (!section) return
  const root = options.root === undefined ? scrollParent(section) : options.root
  const target: HTMLElement | Window = root ?? win
  const scroller = root ?? doc.scrollingElement ?? doc.documentElement
  const top =
    scroller.scrollTop +
    (section.getBoundingClientRect().top - (root ? root.getBoundingClientRect().top : 0)) / scaleOf(root) -
    Number.parseFloat(getComputedStyle(section).scrollMarginTop || "0")
  const instant = reduced(win)
  const focus = () => {
    if (options.focus === false) return
    if (!section.hasAttribute("tabindex")) section.setAttribute("tabindex", "-1")
    section.focus({ preventScroll: true })
  }
  const previous = busy.get(target)
  if (previous) target.removeEventListener("scrollend", previous)
  const land = () => {
    busy.delete(target)
    focus()
    target.dispatchEvent(new Event("scroll"))
  }
  const destination = Math.min(Math.max(0, top), scroller.scrollHeight - scroller.clientHeight)
  if (instant || Math.abs(scroller.scrollTop - destination) < 1) {
    target.scrollTo({ top: destination, behavior: "instant" })
    land()
    return
  }
  busy.set(target, land)
  target.addEventListener("scrollend", land, { once: true })
  target.scrollTo({ top: destination, behavior: "smooth" })
}
