import { createEffect, createSignal, For, onSettled, Show } from "solid-js"
import { path } from "../router"
import { prefersReducedMotion } from "./motion"
import { PageTools } from "./page-tools"

type Heading = { id: string; text: string }

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")

function readHeadings(main: HTMLElement): Heading[] {
  const seen = new Set<string>()
  const out: Heading[] = []
  for (const h of main.querySelectorAll<HTMLHeadingElement>(
    "h2:not([data-slot]):not([data-sodium-block] *):not([data-toc-skip]), .component-api h3",
  )) {
    if (h.closest(".stage-demo, .preview, .block-stage")) continue
    if (h.parentElement?.id === "api" && h.parentElement.querySelector(".api-part h3")) continue
    const text = (h.textContent ?? "").trim()
    if (!text) continue
    const host = h.closest<HTMLElement>("section[id]")
    let id = host?.id || h.id || slug(text)
    while (seen.has(id)) id += "-"
    seen.add(id)
    if (!host && !h.id) h.id = id
    out.push({ id, text })
  }
  return out
}

function Toc() {
  const [headings, setHeadings] = createSignal<Heading[]>([])
  const [title, setTitle] = createSignal("")
  const [active, setActive] = createSignal<string | null>(null)
  const [showTop, setShowTop] = createSignal(false)
  const [longPage, setLongPage] = createSignal(false)
  let list: HTMLDivElement | undefined
  let marker: HTMLSpanElement | undefined

  onSettled(() => {
    const main = document.querySelector<HTMLElement>(".main")
    if (!main) return
    let frame = 0
    const rescan = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const next = readHeadings(main)
        const prev = headings()
        if (next.length !== prev.length || next.some((h, i) => h.id !== prev[i]?.id || h.text !== prev[i]?.text))
          setHeadings(next)
        setTitle(main.querySelector("h1")?.textContent?.trim() ?? "")
        setLongPage(main.scrollHeight > innerHeight * 2)
        spy(next)
      })
    }
    const spy = (items = headings()) => {
      let current: string | null = null
      const line = 140
      for (const h of items) {
        const el = document.getElementById(h.id)
        if (el && el.getBoundingClientRect().top <= line) current = h.id
      }
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2 && items.length)
        current = items[items.length - 1].id
      setActive(current)
      setShowTop(scrollY > 420)
    }
    let scrollFrame = 0
    const onScroll = () => {
      cancelAnimationFrame(scrollFrame)
      scrollFrame = requestAnimationFrame(() => spy())
    }
    const mo = new MutationObserver(rescan)
    mo.observe(main, { childList: true, subtree: true })
    const ro = new ResizeObserver(rescan)
    ro.observe(main)
    addEventListener("scroll", onScroll, { passive: true })
    addEventListener("resize", rescan)
    rescan()
    return () => {
      mo.disconnect()
      ro.disconnect()
      cancelAnimationFrame(frame)
      cancelAnimationFrame(scrollFrame)
      removeEventListener("scroll", onScroll)
      removeEventListener("resize", rescan)
    }
  })

  createEffect(
    () => path(),
    () => {
      setActive(null)
      if (marker) marker.dataset.snap = ""
    },
  )

  createEffect(
    () => [active(), headings(), longPage()] as const,
    ([id]) => {
      requestAnimationFrame(() => {
        if (!list || !marker) return
        const link = id ? list.querySelector<HTMLElement>(`a[href="#${CSS.escape(id)}"]`) : null
        if (!link) {
          marker.style.opacity = "0"
          return
        }
        const snap = marker.style.opacity !== "1" || "snap" in marker.dataset || prefersReducedMotion()
        if (snap) marker.style.transition = "none"
        marker.style.transform = `translateY(${link.offsetTop}px) scaleY(${link.offsetHeight / 16})`
        marker.style.opacity = "1"
        if (snap) {
          void marker.offsetWidth
          marker.style.transition = ""
          delete marker.dataset.snap
        }
      })
    },
  )

  const section = () => headings().find(({ id }) => id === active())?.text ?? title()
  const goTop = () => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" })
  return (
    <>
      <PageTools mark={() => document.querySelector(".main h1")}>
        <button type="button" class="bar-title" aria-label={`${section()}, back to top`} data-dot onClick={goTop}>
          <span>{section()}</span>
        </button>
      </PageTools>
      <aside
        class="toc"
        aria-label="On this page"
        aria-hidden={headings().length < 3 || !longPage() ? "true" : undefined}
        data-agent-hidden
      >
        <Show when={headings().length >= 3 && longPage()}>
          <p class="toc-title">On this page</p>
          <div class="toc-body" ref={list}>
            <span class="toc-marker" ref={marker} aria-hidden="true" />
            <ol class="toc-list">
              <For each={headings()} keyed={(h) => h.id}>
                {(h) => (
                  <li>
                    <a href={`#${h().id}`} aria-current={active() === h().id ? "location" : undefined}>
                      {h().text}
                    </a>
                  </li>
                )}
              </For>
            </ol>
          </div>
          <button
            type="button"
            class={["toc-top", { visible: showTop() }]}
            tabindex={showTop() ? 0 : -1}
            onClick={goTop}
          >
            Back to top ↑
          </button>
        </Show>
      </aside>
    </>
  )
}

export { Toc }
