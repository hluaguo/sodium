import { itemHref } from "../lib/catalog.ts"
import "./home-exhibit.css"
import { createSignal, createEffect, For, onSettled, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { getItem } from "../lib/catalog.ts"
import { orderedBlocks } from "../lib/discovery"
import { ArrowIcon, ArrowLeftIcon, ArrowRightIcon } from "../lib/icons"
import { prefersReducedMotion, useSegmentedIndicator } from "../lib/motion"
import { LiveExample, DemoSkeleton, FitPreview, preloadExample, usePreviewVisibility } from "./home-showcase"

const BLOCKS = [
  "image-compare",
  "product-configurator",
  "execution-inspector",
  "morph-card",
  "connection-beam",
  "media-queue",
  "activity-heatmap",
].map((name) => getItem(name)!)

const BLOCK_SCENES: ReadonlyArray<ReadonlyArray<[number, string]>> = [
  [
    [1000, "[data-sd-image-compare-controls] button:nth-of-type(1)"],
    [2800, "[data-sd-image-compare-controls] button:nth-of-type(3)"],
    [5500, "[data-sd-image-compare-controls] button:nth-of-type(2)"],
  ],
  [
    [1200, '[data-sd-configurator-choice][aria-label^="Chalk"]'],
    [3500, '[data-sd-configurator-choice][aria-label^="160 cm"]'],
    [5700, "[data-sd-configurator-addon]"],
  ],
  [
    [1200, '[id$="-row-plan"] [data-slot="waterfall-row-header"]'],
    [4000, '[id$="-row-compose"] [data-slot="waterfall-row-header"]'],
  ],
  [
    [1200, '[data-morph-open="orbit"]'],
    [5500, "[data-morph-close]"],
  ],
  [
    [1100, "[data-sd-beam-controls] button:nth-child(2)"],
    [3200, '[data-sd-beam-column="source"] button:nth-child(2)'],
    [5500, "[data-sd-beam-controls] button:first-child"],
  ],
  [
    [1200, '[aria-label="Play or pause"]'],
    [4500, '[aria-label="Next track"]'],
    [7500, '[aria-label="Play or pause"]'],
  ],
  [
    [1200, '[aria-label="Next day"]'],
    [3600, '[aria-label="Next day"]'],
    [6000, '[aria-label="Jump to peak day"]'],
  ],
]

function HomeExhibit() {
  let root!: HTMLElement
  let track!: HTMLDivElement
  let tabs!: HTMLDivElement
  let indicator!: HTMLSpanElement
  let progress!: HTMLSpanElement
  let demoStep = 0
  let automaticFocusUntil = 0
  const [active, setActive] = createSignal(0)
  const [ready, setReady] = createSignal(new Set<number>())
  let selection = 0
  const [drag, setDrag] = createSignal(0)
  const [dragging, setDragging] = createSignal(false)
  const [mobile, setMobile] = createSignal(false)
  const { near, visible } = usePreviewVisibility(() => root)
  let pauseUntil = 0
  let elapsed = 0
  let programmatic = false
  let scrollTimer: ReturnType<typeof setTimeout> | undefined
  let dragState: { id: number; start: number; startY: number; last: number; time: number; velocity: number } | undefined
  const distance = (index: number) => {
    const raw = index - active()
    return raw > BLOCKS.length / 2 ? raw - BLOCKS.length : raw < -BLOCKS.length / 2 ? raw + BLOCKS.length : raw
  }
  const stop = () => {
    pauseUntil = Infinity
    automaticFocusUntil = 0
  }
  const scrollTo = (index: number, instant = false) => {
    if (!track || !mobile()) return
    const card = track.children[index] as HTMLElement | undefined
    if (!card) return
    programmatic = true
    track.scrollTo({
      left: card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2,
      behavior: instant || prefersReducedMotion() ? "instant" : "smooth",
    })
    clearTimeout(scrollTimer)
    scrollTimer = setTimeout(() => {
      programmatic = false
    }, 600)
  }
  const warm = async (index: number) => {
    if (ready().has(index)) return
    try {
      await preloadExample(BLOCKS[index])
    } finally {
      setReady((loaded) => new Set([...loaded, index]))
    }
  }
  const select = (index: number, user = true, scroll = true) => {
    if (user) stop()
    const next = (index + BLOCKS.length) % BLOCKS.length
    const intent = ++selection
    const commit = () => {
      if (intent !== selection) return
      elapsed = 0
      demoStep = 0
      if (progress) progress.style.transform = "scaleX(0)"
      setActive(next)
      if (scroll) scrollTo(next)
      if (mobile()) {
        requestAnimationFrame(() => {
          const button = tabs.querySelectorAll("button")[next]
          if (!button) return
          const rail = tabs.getBoundingClientRect()
          const target = button.getBoundingClientRect()
          if (target.left < rail.left || target.right > rail.right) {
            tabs.scrollTo({
              left: button.offsetLeft - (tabs.clientWidth - button.offsetWidth) / 2,
              behavior: "instant",
            })
          }
        })
      }
    }
    if (ready().has(next)) commit()
    else void warm(next).then(commit, commit)
  }
  createEffect(near, (approaching) => {
    if (!approaching) return
    for (const index of [0, 1, 6, 2, 5, 3, 4]) void warm(index).catch(() => undefined)
  })
  useSegmentedIndicator(
    () => tabs,
    () => indicator,
    active,
  )
  onSettled(() => {
    const preloadTimer = setTimeout(() => {
      for (const index of [0, 1, 6]) void warm(index).catch(() => undefined)
    }, 100)
    let frame = 0
    let last = performance.now()
    let hover = false
    let inView = false
    let focus = false
    const media = matchMedia("(max-width: 700px)")
    const reduced = matchMedia("(prefers-reduced-motion: reduce)")
    const measure = () => {
      setMobile(media.matches)
      if (media.matches) scrollTo(active(), true)
    }
    const resize = new ResizeObserver(measure)
    resize.observe(track)
    media.addEventListener("change", measure)
    measure()
    const paint = (now: number) => {
      const playing =
        visible() && !document.hidden && !reduced.matches && !hover && !focus && !dragging() && now > pauseUntil
      if (playing) {
        elapsed += Math.min(now - last, 100)
        const live = track.querySelector<HTMLElement>(".theater-card[data-focused] .theater-live")
        const step = BLOCK_SCENES[active()]?.[demoStep]
        if (step && elapsed >= step[0]) {
          const control = live?.querySelector<HTMLElement>(step[1])
          if (control) {
            automaticFocusUntil = now + 250
            control.click()
            demoStep++
          }
        }
        if (elapsed >= 9500) select(active() + 1, false)
        progress.style.transform = `scaleX(${Math.min(1, elapsed / 9500)})`
      }
      last = now
      frame = requestAnimationFrame(paint)
    }
    const sync = () => {
      cancelAnimationFrame(frame)
      if (inView && !document.hidden && !reduced.matches) {
        last = performance.now()
        frame = requestAnimationFrame(paint)
      }
    }
    const enter = () => {
      hover = true
    }
    const leave = () => {
      hover = false
    }
    const focusIn = (event: FocusEvent) => {
      if (performance.now() < automaticFocusUntil && event.target instanceof HTMLElement) {
        event.target.blur()
        return
      }
      focus = true
    }
    const focusOut = (event: FocusEvent) => {
      focus = root.contains(event.relatedTarget as Node | null)
    }
    root.addEventListener("pointerenter", enter)
    root.addEventListener("pointerleave", leave)
    root.addEventListener("focusin", focusIn)
    root.addEventListener("focusout", focusOut)
    root.addEventListener("pointerdown", stop, true)
    root.addEventListener("keydown", stop, true)
    document.addEventListener("visibilitychange", sync)
    reduced.addEventListener("change", sync)
    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries.at(-1)!.isIntersecting
        sync()
      },
      { threshold: 0.15 },
    )
    observer.observe(root)
    sync()
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(preloadTimer)
      clearTimeout(scrollTimer)
      observer.disconnect()
      resize.disconnect()
      media.removeEventListener("change", measure)
      reduced.removeEventListener("change", sync)
      document.removeEventListener("visibilitychange", sync)
      root.removeEventListener("pointerenter", enter)
      root.removeEventListener("pointerleave", leave)
      root.removeEventListener("focusin", focusIn)
      root.removeEventListener("focusout", focusOut)
      root.removeEventListener("pointerdown", stop, true)
      root.removeEventListener("keydown", stop, true)
    }
  })
  const onDown: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
    if (mobile()) {
      programmatic = false
      clearTimeout(scrollTimer)
      stop()
      return
    }
    dragState = undefined
    if (
      event.button !== 0 ||
      (event.target as HTMLElement).closest(
        ".theater-card[data-focused] .theater-live,button,a,input,textarea,select,[contenteditable],[draggable],[data-no-swipe],[role=button],[role=slider],[role=separator],[role=combobox],[role=tab]",
      )
    )
      return
    for (let el = event.target as HTMLElement | null; el && el !== track; el = el.parentElement) {
      if (getComputedStyle(el).touchAction !== "auto" || el.hasPointerCapture(event.pointerId)) return
    }
    dragState = {
      id: event.pointerId,
      start: event.clientX,
      startY: event.clientY,
      last: event.clientX,
      time: event.timeStamp,
      velocity: 0,
    }
    stop()
  }
  const onMove: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
    if (!dragState || event.pointerId !== dragState.id) return
    if (!dragging()) {
      if (event.target instanceof Element && event.target.hasPointerCapture(event.pointerId)) {
        dragState = undefined
        return
      }
      if (
        Math.abs(event.clientY - dragState.startY) > 8 &&
        Math.abs(event.clientY - dragState.startY) >= Math.abs(event.clientX - dragState.start)
      ) {
        dragState = undefined
        return
      }
      if (Math.abs(event.clientX - dragState.start) < 8) return
      track.setPointerCapture(event.pointerId)
      setDragging(true)
    }
    const delta = event.clientX - dragState.last
    dragState.velocity = delta / Math.max(1, event.timeStamp - dragState.time)
    dragState.last = event.clientX
    dragState.time = event.timeStamp
    setDrag(event.clientX - dragState.start)
  }
  const onRelease: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
    if (!dragState || event.pointerId !== dragState.id) return
    const projected = drag() + (event.timeStamp - dragState.time < 100 ? dragState.velocity * 180 : 0)
    const step = Math.round(-projected / (track.clientWidth * 0.33))
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>(".theater-card")
    if (!dragging() && target?.dataset.index) select(Number(target.dataset.index))
    else if (event.type !== "pointercancel" && step) select(active() + Math.max(-2, Math.min(2, step)))
    setDragging(false)
    setDrag(0)
    dragState = undefined
  }
  const onScroll = () => {
    if (!mobile() || programmatic) return
    clearTimeout(scrollTimer)
    stop()
    scrollTimer = setTimeout(() => {
      const center = track.scrollLeft + track.clientWidth / 2
      const cards = Array.from(track.children) as HTMLElement[]
      let nearest = active()
      cards.forEach((card, index) => {
        if (
          Math.abs(card.offsetLeft + card.offsetWidth / 2 - center) <
          Math.abs(cards[nearest].offsetLeft + cards[nearest].offsetWidth / 2 - center)
        )
          nearest = index
      })
      if (nearest !== active()) select(nearest, true, false)
    }, 120)
  }
  const onKeys: JSX.EventHandler<HTMLElement, KeyboardEvent> = (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return
    if ((event.target as HTMLElement).closest(".theater-live")) return
    event.preventDefault()
    select(
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? BLOCKS.length - 1
          : active() + (event.key === "ArrowRight" ? 1 : -1),
    )
    if (tabs.contains(event.target as Node)) {
      tabs.querySelectorAll("button")[active()]?.focus({ preventScroll: true })
    }
  }
  return (
    <section class="home-band home-exhibit-section" ref={root} aria-labelledby="exhibit-title" onKeyDown={onKeys}>
      <div class="home-heading home-band-inner" data-agent-hidden>
        <h2 id="exhibit-title">Blocks &amp; Motion</h2>
        <a class="home-link" href="/blocks">
          View all {orderedBlocks.length} <ArrowIcon />
        </a>
      </div>
      <div
        class="theater-track"
        ref={track}
        tabindex={0}
        role="region"
        aria-label="Live block carousel"
        data-dragging={dragging() ? "" : undefined}
        style={{ "--drag": `${drag()}px` }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onRelease}
        onPointerCancel={onRelease}
        onScroll={onScroll}
      >
        <For each={BLOCKS}>
          {(item, index) => (
            <div
              class="theater-card"
              data-index={index()}
              data-focused={active() === index() ? "" : undefined}
              data-side={distance(index())}
              style={{ "--distance": distance(index()), "--depth": Math.abs(distance(index())) }}
              aria-hidden={active() !== index() ? "true" : undefined}
              onClick={() => {
                if (mobile() && active() !== index()) select(index())
              }}
            >
              <div
                class="theater-live exhibit-demo"
                inert={active() !== index()}
                data-agent-hidden={active() !== index() ? "" : undefined}
              >
                <FitPreview block item={item.name}>
                  <Show
                    when={near() && ready().has(index()) && Math.abs(distance(index())) <= 2}
                    fallback={<DemoSkeleton block />}
                  >
                    <LiveExample item={item} block />
                  </Show>
                </FitPreview>
              </div>
            </div>
          )}
        </For>
      </div>
      <div class="theater-footer home-band-inner" data-agent-hidden>
        <div class="theater-caption">
          <button class="theater-arrow" type="button" aria-label="Previous block" onClick={() => select(active() - 1)}>
            <ArrowLeftIcon />
          </button>
          <div class="theater-title">
            <div class="theater-title-box">
              <h3>{BLOCKS[active()].title}</h3>
            </div>
            <span class="theater-progress">
              <span ref={progress} />
            </span>
          </div>
          <a class="theater-open" href={itemHref(BLOCKS[active()])}>
            Open docs <ArrowIcon />
          </a>
          <button class="theater-arrow" type="button" aria-label="Next block" onClick={() => select(active() + 1)}>
            <ArrowRightIcon />
          </button>
        </div>
        <div class="theater-tabs-wrap">
          <div class="exhibit-tabs exhibit-segmented" ref={tabs} role="group" aria-label="Select a block">
            <span class="nav-indicator" ref={indicator} aria-hidden="true" />
            <For each={BLOCKS}>
              {(item, index) => (
                <button
                  type="button"
                  aria-pressed={active() === index() ? "true" : "false"}
                  onClick={() => select(index())}
                >
                  {item.title}
                </button>
              )}
            </For>
          </div>
        </div>
      </div>
    </section>
  )
}
export { HomeExhibit }
export { HomeShowcase } from "./home-showcase"
