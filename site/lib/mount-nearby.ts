import { createSignal, onSettled } from "solid-js"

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
