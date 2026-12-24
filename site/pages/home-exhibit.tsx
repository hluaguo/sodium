import { itemHref } from "../lib/catalog.ts"
import "./home-exhibit.css"
import { createSignal, createEffect, For, onSettled, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { getItem } from "../lib/catalog.ts"
import { ArrowIcon, ArrowLeftIcon, ArrowRightIcon } from "../lib/icons"
import { joinJourney } from "../lib/journey"
import { mountTurn } from "../lib/mount-nearby"
import { prefersReducedMotion, useSegmentedIndicator } from "../lib/motion"
import { clamp } from "../lib/scene"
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
  const [active, setActive] = createSignal(
    BLOCKS.findIndex(
      (item) => item.name === (matchMedia("(max-width: 700px)").matches ? "morph-card" : "execution-inspector"),
    ),
  )
  const [ready, setReady] = createSignal(new Set<number>())
  const [mounted, setMounted] = createSignal(new Set<number>())
  const [leaving, setLeaving] = createSignal(false)
  let selection = 0
  const [drag, setDrag] = createSignal(0)
  const [dragging, setDragging] = createSignal(false)
  const [mobile, setMobile] = createSignal(false)
  const { near, visible, autoplay } = usePreviewVisibility(() => root)
  const [stopped, setStopped] = createSignal(false)
  const [hovered, setHovered] = createSignal(false)
  const [focused, setFocused] = createSignal(false)
  let elapsed = 0
  let journey: ReturnType<typeof joinJourney> | undefined
  let programmatic = false
  let scrollTimer: ReturnType<typeof setTimeout> | undefined
  let dragState: { id: number; start: number; startY: number; last: number; time: number; velocity: number } | undefined
  const apart = (index: number, from: number) => {
    const raw = index - from
    return raw > BLOCKS.length / 2 ? raw - BLOCKS.length : raw < -BLOCKS.length / 2 ? raw + BLOCKS.length : raw
  }
  const distance = (index: number) => apart(index, active())
  const stop = () => {
    setStopped(true)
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
  const showTab = (index: number) => {
    const button = tabs.querySelectorAll("button")[index]
    if (!button) return
    const rail = tabs.getBoundingClientRect()
    const target = button.getBoundingClientRect()
    if (target.left >= rail.left && target.right <= rail.right) return
    tabs.scrollTo({ left: button.offsetLeft - (tabs.clientWidth - button.offsetWidth) / 2, behavior: "instant" })
  }
  const requests = new Map<number, Promise<void>>()
  const warm = (index: number) => {
    const cached = requests.get(index)
    if (cached) return cached
    const request = preloadExample(BLOCKS[index]).finally(() => {
      setReady((loaded) => new Set([...loaded, index]))
    })
    requests.set(index, request)
    return request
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
      setLeaving(false)
      if (scroll) scrollTo(next)
      if (mobile()) requestAnimationFrame(() => showTab(next))
    }
    if (ready().has(next)) commit()
    else void warm(next).then(commit, commit)
  }
  createEffect(
    () => ({ current: near() ? active() : null, sides: !mobile() || stopped() || leaving() }),
    ({ current, sides }) => {
      setMounted((old) => new Set([...old].filter((index) => current !== null && Math.abs(apart(index, current)) <= 1)))
      if (current === null) return
      let live = true
      const fill = async () => {
        for (const offset of sides ? [0, 1, -1] : [0]) {
          const index = (current + offset + BLOCKS.length) % BLOCKS.length
          await warm(index).catch(() => undefined)
          if (live && !mounted().has(index)) await mountTurn(() => !live || (!offset && visible()))
          if (!live) return
          setMounted((old) => new Set([...old, index]))
        }
      }
      void fill()
      return () => {
        live = false
      }
    },
  )
  useSegmentedIndicator(
    () => tabs,
    () => indicator,
    active,
  )
  createEffect(
    () => autoplay() && !stopped() && !hovered() && !focused(),
    (playing) => {
      if (!playing) return
      let frame = 0
      let last = performance.now()
      const paint = (now: number) => {
        elapsed += Math.min(now - last, 100)
        last = now
        const step = BLOCK_SCENES[active()]?.[demoStep]
        if (step && elapsed >= step[0]) {
          const live = track.querySelector<HTMLElement>(".theater-card[data-focused] .theater-live")
          const control = live?.querySelector<HTMLElement>(step[1])
          if (control) {
            automaticFocusUntil = now + 250
            control.click()
            demoStep++
          }
        }
        if (elapsed >= 7500 && !leaving()) setLeaving(true)
        if (elapsed >= 9500) select(active() + 1, false)
        progress.style.transform = `scaleX(${Math.min(1, elapsed / 9500)})`
        journey?.nudge()
        frame = requestAnimationFrame(paint)
      }
      frame = requestAnimationFrame(paint)
      return () => cancelAnimationFrame(frame)
    },
  )
  onSettled(() => {
    journey = joinJourney(root, {
      plumb: "out",
      locate() {
        const bar = progress.parentElement!.getBoundingClientRect()
        if (!bar.width) {
          const tab = tabs.querySelector('[aria-pressed="true"]')?.getBoundingClientRect()
          const rail = tabs.getBoundingClientRect()
          return (
            tab && { x: clamp(tab.left + 15, rail.left + 8, rail.right - 8), y: tab.top + tab.height / 2, width: 8 }
          )
        }
        return { x: bar.left + bar.width * Math.min(1, elapsed / 9500), y: bar.top + bar.height / 2, width: 14 }
      },
    })
    const media = matchMedia("(max-width: 700px)")
    const measure = () => {
      setMobile(media.matches)
      if (!media.matches) return
      scrollTo(active(), true)
      showTab(active())
    }
    const resize = new ResizeObserver(measure)
    resize.observe(track)
    media.addEventListener("change", measure)
    measure()
    const follow = () => journey?.nudge()
    tabs.addEventListener("scroll", follow, { passive: true })
    root.addEventListener("pointerdown", stop, true)
    root.addEventListener("keydown", stop, true)
    return () => {
      journey?.leave()
      selection++
      clearTimeout(scrollTimer)
      resize.disconnect()
      media.removeEventListener("change", measure)
      tabs.removeEventListener("scroll", follow)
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
    const buttons = Array.from(tabs.querySelectorAll("button"))
    const from = buttons.indexOf(event.target as HTMLButtonElement)
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? BLOCKS.length - 1
          : ((from < 0 ? active() : from) + (event.key === "ArrowRight" ? 1 : -1) + BLOCKS.length) % BLOCKS.length
    select(next)
    if (from >= 0) buttons[next]?.focus({ preventScroll: true })
  }
  return (
    <section
      class="home-band home-exhibit-section"
      ref={root}
      aria-labelledby="exhibit-title"
      onKeyDown={onKeys}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocusIn={(event) => {
        if (performance.now() < automaticFocusUntil && event.target instanceof HTMLElement) event.target.blur()
        else setFocused(true)
      }}
      onFocusOut={(event) => setFocused(root.contains(event.relatedTarget as Node | null))}
    >
      <div class="home-heading home-band-inner" data-agent-hidden>
        <h2 id="exhibit-title">Blocks in action</h2>
        <a class="home-link" href="/blocks">
          Browse blocks <ArrowIcon />
        </a>
      </div>
      <div
        class="theater-track"
        ref={track}
        tabindex={0}
        role="region"
        aria-label="Blocks and motion examples"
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
                  <Show when={mounted().has(index())} fallback={<DemoSkeleton block />}>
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
                  onPointerEnter={() => void warm(index()).catch(() => undefined)}
                  onFocus={() => void warm(index()).catch(() => undefined)}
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
