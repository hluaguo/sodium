import { createSignal, onSettled } from "solid-js"
import { HomeHero } from "./home-hero"
import { HomeFeatures } from "./home-features"
import { HomeFaq } from "./home-faq"
import { HomeShowcase, HomeExhibit } from "./home-exhibit"
import { useScrollReveal, createLinearizer, selectHomeText } from "../lib/home-feel"
import { StarLink } from "../lib/github"
import { ArrowRightIcon } from "../lib/icons"
import { framework } from "../lib/framework"
import { FRAMEWORK_INFO } from "../lib/catalog.ts"
import { copyText } from "../lib/clipboard"
import { CheckIcon, CopyIcon } from "../lib/copy"
import "./home.css"

function setupFinaleIntro(content: HTMLDivElement) {
  if (typeof IntersectionObserver === "undefined") return
  const motion = matchMedia("(prefers-reduced-motion: reduce)")
  const compact = matchMedia("(max-width: 640px), (pointer: coarse)")
  let frame = 0
  let previous = 0
  let progress = 0
  let target = 0
  let duration = 0
  let animations: Animation[] = []
  const seek = (position: number) => {
    progress = position
    for (const animation of animations) animation.currentTime = duration * position
  }
  const advance = (now: number) => {
    const step = Math.max(0, now - previous) / duration
    previous = now
    seek(target > progress ? Math.min(target, progress + step) : Math.max(target, progress - 3 * step))
    frame = progress === target ? 0 : requestAnimationFrame(advance)
  }
  const sync = () => {
    cancelAnimationFrame(frame)
    frame = 0
    animations = content.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation)
    duration = Math.max(0, ...animations.map((a) => Number(a.effect!.getComputedTiming().endTime)))
    seek(target)
  }
  const clearance = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom) || 0
  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1]!
      const viewport = entry.rootBounds?.height ?? window.innerHeight - clearance
      const travel = Math.max(1, Math.min(entry.boundingClientRect.height, viewport))
      target = Math.max(0, Math.min(1, (viewport - entry.boundingClientRect.top) / travel))
      if (content.querySelector(":focus-visible")) target = 1
      if (!duration || frame || progress === target) return
      previous = performance.now()
      frame = requestAnimationFrame(advance)
    },
    { rootMargin: `0px 0px -${clearance}px`, threshold: Array.from({ length: 101 }, (_, i) => i / 100) },
  )
  const focus = () => {
    target = 1
    seek(1)
  }
  content.dataset.intro = ""
  sync()
  observer.observe(content)
  motion.addEventListener("change", sync)
  compact.addEventListener("change", sync)
  content.addEventListener("focusin", focus)
  return () => {
    observer.disconnect()
    motion.removeEventListener("change", sync)
    compact.removeEventListener("change", sync)
    content.removeEventListener("focusin", focus)
    cancelAnimationFrame(frame)
  }
}

function HomeFinale() {
  let content!: HTMLDivElement
  let commandEl: HTMLElement | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  const [copied, setCopied] = createSignal(false)
  const attempts = createLinearizer()
  const command = () =>
    `npm install ${FRAMEWORK_INFO[framework()].packages.filter((p) => p.startsWith("@ui-sdk/")).join(" ")}`
  onSettled(() => setupFinaleIntro(content))
  onSettled(() => () => {
    attempts.next()
    clearTimeout(timer)
  })
  const copy = async () => {
    const token = attempts.next()
    clearTimeout(timer)
    setCopied(true)
    const value = command()
    const ok = await copyText(value)
    if (!attempts.isCurrent(token)) return
    if (!ok || command() !== value) {
      setCopied(false)
      selectHomeText(commandEl)
      return
    }
    timer = setTimeout(() => setCopied(false), 1600)
  }
  return (
    <section class="home-band home-finale" data-agent-hidden aria-labelledby="home-finale-title">
      <div class="home-band-inner finale-inner">
        <div class="finale-copy" ref={content}>
          <h2 id="home-finale-title">
            <span>Start</span> <span>building</span>
            <br />
            <span>with</span> <span>Sodium</span>
          </h2>
          <div class="home-actions finale-actions">
            <StarLink class="finale-cta" />
            <a class="home-pill" href="/docs">
              Get started <ArrowRightIcon />
            </a>
          </div>
          <div class="finale-install">
            <code ref={commandEl} tabindex={-1}>
              {command()}
            </code>
            <button
              type="button"
              aria-label={copied() ? "Copied install command" : "Copy install command"}
              onClick={() => void copy()}
            >
              {copied() ? <CheckIcon /> : <CopyIcon />}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function Home() {
  let root: HTMLDivElement | undefined
  useScrollReveal(() => root, "[data-home-reveal]")
  return (
    <div class="home" ref={root}>
      <HomeHero />
      <HomeShowcase />
      <HomeExhibit />
      <HomeFeatures />
      <HomeFaq />
      <HomeFinale />
    </div>
  )
}

export { Home }
