import { createSignal, onSettled } from "solid-js"

type Turn = { due: () => boolean; take: () => void }
const turns: Turn[] = []
let serving = false

const idle = () =>
  new Promise<void>((resolve) => {
    if (typeof requestIdleCallback === "function") requestIdleCallback(() => resolve(), { timeout: 200 })
    else requestAnimationFrame(() => resolve())
  })

const rest = () =>
  new Promise<void>((resolve) => {
    let at = scrollY
    let still = 0
    const look = () => {
      still = scrollY === at ? still + 1 : 0
      at = scrollY
      if (still > 10 || turns.some((turn) => turn.due())) resolve()
      else requestAnimationFrame(look)
    }
    look()
  })

async function serve() {
  serving = true
  while (turns.length) {
    await rest()
    const [turn] = turns.splice(
      Math.max(
        0,
        turns.findIndex((entry) => entry.due()),
      ),
      1,
    )
    await idle()
    turn!.take()
  }
  serving = false
}

export const mountTurn = (due: () => boolean) =>
  new Promise<void>((take) => {
    turns.push({ due, take })
    if (!serving) void serve()
  })

export function mountNearby(element: () => HTMLElement | undefined) {
  const [mounted, setMounted] = createSignal(false)
  let observer: IntersectionObserver | undefined
  function mount() {
    observer?.disconnect()
    setMounted(true)
  }
  onSettled(() => {
    const node = element()
    if (!node || mounted() || typeof IntersectionObserver === "undefined") return mount()
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) mount()
      },
      { rootMargin: "360px 0px" },
    )
    observer.observe(node)
    return () => observer?.disconnect()
  })
  return { mounted, mount }
}
