import { scrollParent } from "./sodium-scroll-spy"

export type NavbarLink = { id: string; label: string; href: string; description?: string }
/** A group of links that opens from one trigger. */
export type NavbarSection = { id: string; label: string; links: NavbarLink[] }
export type NavbarItem = NavbarLink | NavbarSection
/** A call to action, drawn as a button-styled link. */
export type NavbarAction = { id: string; label: string; href: string; variant?: "primary" | "outline" | "ghost" }
/**
 * How the bar moves. `pill` glides a highlight to the link under the pointer,
 * `expand` grows the bar into a full-width panel for sections, `island` turns it
 * into a floating pill once the page scrolls, and `hide` slides it away while
 * scrolling down and back on the way up.
 */
export type NavbarMotion = "none" | "pill" | "expand" | "island" | "hide"

export const isSection = (item: NavbarItem): item is NavbarSection => "links" in item

/** In-page links are a location in the page; other links are pages. */
export const currentKind = (link: NavbarLink) => (link.href.startsWith("#") ? "location" : "page")

export const sectionHasCurrent = (section: NavbarSection, current: string | undefined) =>
  current !== undefined && section.links.some((link) => link.id === current)

const modified = (event: MouseEvent) =>
  event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey

/** Hand a plain click to `onNavigate`, leaving new-tab and download clicks to the browser. */
export function navigateWith(onNavigate: ((id: string) => void) | undefined, id: string, event: MouseEvent) {
  if (!onNavigate || modified(event)) return false
  event.preventDefault()
  onNavigate(id)
  return true
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("")

export type NavbarScrollState = { scrolled: boolean; hidden: boolean }

/**
 * Follow the nearest scrolling ancestor of `el`, or the window, and report whether
 * the page has left the top and whether the bar should step aside. Hiding needs a
 * deliberate scroll down past the bar; any scroll up brings it back. Returns a
 * function that stops listening.
 */
export function watchNavbarScroll(el: HTMLElement, onChange: (state: NavbarScrollState) => void) {
  const win = el.ownerDocument.defaultView ?? window
  const root = scrollParent(el)
  const target: HTMLElement | Window = root ?? win
  const scroller = root ?? el.ownerDocument.scrollingElement ?? el.ownerDocument.documentElement
  let last = scroller.scrollTop
  let travel = 0
  let state: NavbarScrollState = { scrolled: false, hidden: false }
  let frame = 0
  const read = () => {
    frame = 0
    const top = Math.max(0, scroller.scrollTop)
    const delta = top - last
    last = top
    travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta
    const scrolled = top > 8
    let hidden = state.hidden
    if (top <= el.offsetHeight) hidden = false
    else if (travel > 24) hidden = true
    else if (travel < -8) hidden = false
    if (scrolled === state.scrolled && hidden === state.hidden) return
    state = { scrolled, hidden }
    onChange(state)
  }
  const queue = () => {
    if (!frame) frame = win.requestAnimationFrame(read)
  }
  target.addEventListener("scroll", queue, { passive: true })
  read()
  return () => {
    win.cancelAnimationFrame(frame)
    target.removeEventListener("scroll", queue)
  }
}

/**
 * Turn the box of the floating pill, which CSS lays out, into the transforms that
 * shrink the full-width surface onto it: how far the caps travel inward and how
 * much the middle scales. Keeps the surface's corners true on every frame.
 */
export function measureIsland(root: HTMLElement, frame: HTMLElement, cap: HTMLElement) {
  const width = root.clientWidth
  const capWidth = cap.offsetWidth
  const inset = Math.max(0, frame.offsetLeft)
  const span = Math.max(1, width - 2 * capWidth)
  root.style.setProperty("--_navbar-island-inset", `${inset}px`)
  root.style.setProperty("--_navbar-island-scale", String(Math.max(0, frame.offsetWidth - 2 * capWidth) / span))
}

/**
 * Glide the highlight onto `target`, an item inside `container`, or fade it out
 * for `null`. Its caps travel and its middle, 100px wide in layout, scales, so the
 * corners stay true. Appearing from nothing places it without travel.
 */
export function placePill(container: HTMLElement, pill: HTMLElement, cap: HTMLElement, target: HTMLElement | null) {
  if (!target) {
    pill.removeAttribute("data-visible")
    return
  }
  const box = container.getBoundingClientRect()
  // Measure the item's own trigger or link: an open panel renders inside the item.
  const rect = (target.querySelector(":scope > a, :scope > button") ?? target).getBoundingClientRect()
  const scale = container.offsetWidth ? box.width / container.offsetWidth : 1
  const x = Math.round((rect.left - box.left) / scale)
  const width = Math.round(rect.width / scale)
  const radius = cap.offsetWidth
  const jump = !pill.hasAttribute("data-visible")
  if (jump) pill.setAttribute("data-jump", "")
  pill.style.setProperty("--_pill-x", `${x}px`)
  pill.style.setProperty("--_pill-end", `${x + width - radius}px`)
  pill.style.setProperty("--_pill-scale", String(Math.max(0, width - 2 * radius + 1) / 100))
  pill.setAttribute("data-visible", "")
  if (jump) {
    void pill.offsetWidth
    pill.removeAttribute("data-jump")
  }
}

/** Scale for the expanding panel's body, whose layout height is 100px. */
export const panelScale = (height: number) => Math.max(0, height) / 100
