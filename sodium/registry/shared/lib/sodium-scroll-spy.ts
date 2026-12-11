/**
 * Report which section a reader is in, framework-free. Works for the window or
 * any scrolling ancestor of the sections, which it finds on its own. A section
 * becomes active once its top passes `offset` of the way down the viewport; at
 * the end of the scroll range the last section is active.
 */

export type ScrollSpyOptions = {
  /** Fraction of the viewport height used as the reading line. Default 0.25. */
  offset?: number
  /** The scrolling element. Defaults to the nearest scrolling ancestor of the first section. */
  root?: HTMLElement | null
}

const reduced = (win: Window) => win.matchMedia("(prefers-reduced-motion: reduce)").matches
const busy = new WeakMap<object, number>()

/** The nearest ancestor that scrolls vertically, or `null` for the document. */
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

/** Rendered size over layout size, for scrollers inside a CSS-scaled container. */
const scaleOf = (root: HTMLElement | null) => {
  if (!root || !root.offsetHeight) return 1
  return root.getBoundingClientRect().height / root.offsetHeight || 1
}

function sectionsFor(ids: readonly string[], doc: Document) {
  return ids.map((id) => doc.getElementById(id)).filter((el): el is HTMLElement => !!el)
}

/** The id of the section the reading line is in. */
export function activeSection(ids: readonly string[], options: ScrollSpyOptions & { document?: Document } = {}) {
  const doc = options.document ?? document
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

/**
 * Call `onChange` with the active section id now and whenever it changes.
 * While `scrollToSection` is moving the view, changes wait until it lands.
 * Returns a function that stops observing.
 */
export function scrollSpy(
  ids: readonly string[],
  onChange: (id: string) => void,
  options: ScrollSpyOptions & { document?: Document } = {},
) {
  const doc = options.document ?? document
  const win = doc.defaultView ?? window
  const root = options.root === undefined ? scrollParent(sectionsFor(ids, doc)[0]) : options.root
  const target: HTMLElement | Window = root ?? win
  let current: string | undefined
  let frame = 0
  const read = () => {
    frame = 0
    if (busy.has(target)) return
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

/**
 * Bring a section to the top of its scroller, smoothly unless the reader
 * prefers reduced motion, then move focus to it without scrolling again.
 */
export function scrollToSection(id: string, options: ScrollSpyOptions & { document?: Document; focus?: boolean } = {}) {
  const doc = options.document ?? document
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
  win.clearTimeout(busy.get(target))
  // Move focus once the view lands: focusing mid-flight can cut a smooth scroll short.
  const land = () => {
    win.clearTimeout(busy.get(target))
    busy.delete(target)
    target.removeEventListener("scrollend", land)
    focus()
    target.dispatchEvent(new Event("scroll"))
  }
  const destination = Math.max(0, top)
  if (instant || Math.abs(scroller.scrollTop - destination) < 1) {
    target.scrollTo({ top: destination, behavior: "instant" })
    land()
    return
  }
  busy.set(target, win.setTimeout(land, 1200))
  target.addEventListener("scrollend", land, { once: true })
  target.scrollTo({ top: destination, behavior: "smooth" })
}
