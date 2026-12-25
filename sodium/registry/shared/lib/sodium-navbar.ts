import { scrollParent } from "./sodium-scroll-spy"

export type NavbarLink<Node = unknown> = {
  id: string
  label: string
  href: string
  description?: string
  icon?: () => Node
  preview?: () => Node
}
export type NavbarSection<Node = unknown> = { id: string; label: string; links: NavbarLink<Node>[] }
export type NavbarItem<Node = unknown> = NavbarLink<Node> | NavbarSection<Node>
export type NavbarAction = { id: string; label: string; href: string; variant?: "primary" | "outline" | "ghost" }
export type NavbarMotion = "none" | "pill" | "expand" | "island" | "hide"

export const isSection = <Node>(item: NavbarItem<Node>): item is NavbarSection<Node> => "links" in item

export function previewedLink<Node>(
  section: NavbarSection<Node>,
  pointed: string | undefined,
  current: string | undefined,
) {
  const links = section.links.filter((link) => link.preview)
  return (links.find((link) => link.id === pointed) ?? links.find((link) => link.id === current) ?? links[0])?.id
}

export const currentKind = (link: NavbarLink) => (link.href.startsWith("#") ? "location" : "page")

export const sectionHasCurrent = (section: NavbarSection, current: string | undefined) =>
  current !== undefined && section.links.some((link) => link.id === current)

const modified = (event: MouseEvent) =>
  event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey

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

export function measureIsland(root: HTMLElement, frame: HTMLElement, cap: HTMLElement) {
  const width = root.clientWidth
  const capWidth = cap.offsetWidth
  const inset = Math.max(0, frame.offsetLeft)
  const span = Math.max(1, width - 2 * capWidth)
  root.style.setProperty("--_navbar-island-inset", `${inset}px`)
  root.style.setProperty("--_navbar-island-scale", String(Math.max(0, frame.offsetWidth - 2 * capWidth) / span))
}

export function placePill(container: HTMLElement, pill: HTMLElement, cap: HTMLElement, target: HTMLElement | null) {
  if (!target) {
    pill.removeAttribute("data-visible")
    return
  }
  const box = container.getBoundingClientRect()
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

export const panelScale = (height: number) => Math.max(0, height) / 100
