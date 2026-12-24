import { Portal, type JSX } from "@solidjs/web"
import { createSignal, onSettled, Show } from "solid-js"

const [slot, setSlot] = createSignal<HTMLElement>()
const [passed, setPassed] = createSignal(false)
const [tint, setTint] = createSignal<{ ground: string; ink: string }>()
export { passed, setSlot, tint }

export function PageTools(props: { mark: () => Element | null | undefined; children: JSX.Element }) {
  onSettled(() => {
    const events = new AbortController()
    const { signal } = events
    let frame = 0
    const check = () => {
      frame = 0
      const line = slot()?.getBoundingClientRect().bottom ?? 0
      const mark = props.mark()?.getBoundingClientRect()
      setPassed(!!mark && mark.bottom < line)
    }
    const queue = () => {
      frame ||= requestAnimationFrame(check)
    }
    const size = new ResizeObserver(queue)
    size.observe(document.body)
    window.addEventListener("scroll", queue, { signal, passive: true })
    window.addEventListener("resize", queue, { signal })
    return () => {
      events.abort()
      size.disconnect()
      cancelAnimationFrame(frame)
      setPassed(false)
    }
  })
  return <Show when={slot()}>{(mount) => <Portal mount={mount()}>{props.children}</Portal>}</Show>
}

export function tintBar(section: HTMLElement) {
  const style = getComputedStyle(section)
  const colors = { ground: style.getPropertyValue("--sd-bg"), ink: style.getPropertyValue("--sd-fg") }
  let watch: IntersectionObserver | undefined
  const release = () => setTint((now) => (now === colors ? undefined : now))
  const aim = () => {
    watch?.disconnect()
    const line = Math.round((slot()?.getBoundingClientRect().bottom ?? 72) / 2)
    watch = new IntersectionObserver(
      (entries) => {
        if (entries.at(-1)!.isIntersecting) setTint(colors)
        else release()
      },
      { rootMargin: `${-line}px 0px ${line + 1 - innerHeight}px 0px` },
    )
    watch.observe(section)
  }
  aim()
  window.addEventListener("resize", aim)
  return () => {
    window.removeEventListener("resize", aim)
    watch?.disconnect()
    release()
  }
}
