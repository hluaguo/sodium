import { scrollSpy } from "@/lib/sodium-scroll-spy"

export function highlightSection(nav: HTMLElement) {
  const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'))
  const sections = links.map((link) => link.hash.slice(1))
  return scrollSpy(sections, (id) => {
    for (const link of links) {
      if (link.hash === "#" + id) link.setAttribute("aria-current", "location")
      else link.removeAttribute("aria-current")
    }
  })
}
