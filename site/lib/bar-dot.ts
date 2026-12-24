import { prefersReducedMotion } from "./motion"

const size = 8
const signal = { x: 25.6 / 32, y: 13.1 / 32, scale: 0.55 }

export function startBarDot(bar: HTMLElement, dot: HTMLElement) {
  const root = document.documentElement
  const events = new AbortController()
  let shown = false
  let traveller: DOMRect | undefined

  const corner = (target: HTMLElement) => {
    let x = 0
    let y = 0
    for (let node: HTMLElement | null = target; node && node !== bar; node = node.offsetParent as HTMLElement | null) {
      x += node.offsetLeft
      y += node.offsetTop
    }
    return { x, y }
  }
  const drawn = (selector: string) =>
    [...bar.querySelectorAll<HTMLElement>(selector)].find((node) => node.offsetWidth > 0)
  const aim = () => {
    if (root.hasAttribute("data-journey")) return
    const word = drawn(bar.hasAttribute("data-passed") ? ".bar-live [data-dot]" : ".site-nav [aria-current]")
    if (word) {
      const { x, y } = corner(word)
      return { x: x + word.offsetWidth / 2, y: y + word.offsetHeight - 6, scale: 1 }
    }
    const mark = drawn(".logo-mark")!
    const { x, y } = corner(mark)
    return { x: x + mark.offsetWidth * signal.x, y: y + mark.offsetHeight * signal.y, scale: signal.scale }
  }
  const pose = ({ x, y, scale }: { x: number; y: number; scale: number }) =>
    `translate(${(x - size / 2).toFixed(1)}px, ${(y - size / 2).toFixed(1)}px) scale(${scale})`
  const start = () => {
    if (shown) return getComputedStyle(dot).transform
    if (!traveller) return
    const box = bar.getBoundingClientRect()
    return pose({
      x: traveller.x + traveller.width / 2 - box.x,
      y: traveller.y + traveller.height / 2 - box.y,
      scale: traveller.width / size,
    })
  }
  const place = (glide: boolean) => {
    if (!bar.offsetWidth) return
    const goal = aim()
    dot.style.opacity = goal ? "1" : "0"
    if (!goal) {
      shown = false
      return
    }
    const to = pose(goal)
    const from = start()
    shown = true
    traveller = undefined
    if (dot.style.transform === to) return
    dot.style.transform = to
    for (const flight of dot.getAnimations()) if (!(flight instanceof CSSTransition)) flight.cancel()
    if (!from || !glide || prefersReducedMotion()) return
    const origin = new DOMMatrix(from)
    const distance = Math.hypot(goal.x - origin.e, goal.y - origin.f)
    dot.animate(
      { transform: [from, to] },
      { duration: Math.min(620, 260 + distance * 0.7), easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
    )
  }

  document.addEventListener(
    "click",
    () => {
      traveller = document.querySelector(".journey-dot:not([hidden])")?.getBoundingClientRect()
    },
    { signal: events.signal, capture: true },
  )
  const changes = new MutationObserver(() => place(true))
  changes.observe(bar, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["aria-current", "data-dot", "data-passed"],
  })
  changes.observe(root, { attributes: true, attributeFilter: ["data-journey"] })
  const sizes = new ResizeObserver(() => place(false))
  for (const node of [bar, ...bar.querySelectorAll(".site-nav, .bar-live")]) sizes.observe(node)
  place(false)
  return () => {
    events.abort()
    changes.disconnect()
    sizes.disconnect()
  }
}
