import { createSignal, For, onSettled } from "solid-js"
import kettle from "../../frames/kit/library/posters/home-by-six.webp"
import speaker from "../../frames/kit/library/posters/concrete-speaker.webp"
import chart from "../../frames/kit/library/posters/sea-chart.webp"
import sole from "../../frames/kit/library/posters/instant-sole.webp"
import kiln from "../../frames/kit/library/posters/kiln-turn.webp"
import { joinJourney, startJourney, travelling } from "../lib/journey"
import { tintBar } from "../lib/page-tools"
import { between, createScene, follow, glide, mix } from "../lib/scene"
import { HomeDirect } from "./home-direct"
import { HomeHero } from "./home-hero"
import { HomeRequest } from "./home-request"
import { HomeSeam } from "./home-seam"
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

const reels = [
  { poster: kettle, focus: 50 },
  { poster: speaker, focus: 48 },
  { poster: chart, focus: 50 },
  { poster: sole, focus: 50 },
  { poster: kiln, focus: 50 },
]
const stops = [
  [0.14, 0.4],
  [0.7, 0.34],
  [0.3, 0.46],
  [0.5, 0.4],
] as const

function setupLamp(view: HTMLElement, lit: HTMLElement) {
  let x = -1
  let y = -1
  let size = 0
  const journey = joinJourney(view, { bloom: true, exit: "left", arrive: () => lamp.wake() })
  const lamp = createScene(view, {
    draw({ width, height, time, over, still, x: px, y: py }, dt) {
      const leg = Math.min(stops.length - 1.001, time / 1.7)
      const from = stops[Math.floor(leg)]!
      const to = stops[Math.floor(leg) + 1]!
      const u = glide(between(leg % 1, 0.2, 1))
      const tx = over ? px : still ? width / 2 : mix(from[0], to[0], u) * width
      const ty = over ? py : still ? height * 0.4 : mix(from[1], to[1], u) * height
      const reach = Math.max(170, Math.min(width, height) * (over ? 0.36 : 0.3))
      x = dt && x >= 0 ? follow(x, tx, dt, 9) : tx
      y = dt && y >= 0 ? follow(y, ty, dt, 9) : ty
      size = dt ? follow(size, reach, dt, 5) : reach
      journey.move({ x, y, width: size * 2 })
      const glow = size * (travelling() ? journey.light() : 1)
      const mask = `radial-gradient(circle at ${x.toFixed(1)}px ${y.toFixed(1)}px, #000 ${glow * 0.72}px, transparent ${glow}px)`
      lit.style.maskImage = mask
      return time < stops.length * 1.7 || Math.abs(x - tx) + Math.abs(y - ty) + Math.abs(size - reach) > 0.5
    },
  })
  return () => {
    journey.leave()
    lamp.dispose()
  }
}

function LampReels() {
  return (
    <For each={reels}>
      {(reel) => <img src={reel.poster} alt="" loading="lazy" style={{ "object-position": `${reel.focus}% 50%` }} />}
    </For>
  )
}

function HomeFinale() {
  let view!: HTMLElement
  let lit!: HTMLDivElement
  let commandEl: HTMLElement | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  const [copied, setCopied] = createSignal(false)
  const attempts = createLinearizer()
  const command = () =>
    `npm install ${FRAMEWORK_INFO[framework()].packages.filter((p) => p.startsWith("@ui-sdk/")).join(" ")}`
  onSettled(() => setupLamp(view, lit))
  onSettled(() => tintBar(view))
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
    <section ref={view} class="home-band home-finale" data-agent-hidden aria-labelledby="home-finale-title">
      <div class="lamp-dim" aria-hidden="true">
        <LampReels />
      </div>
      <div class="lamp-lit" ref={lit} aria-hidden="true">
        <LampReels />
      </div>
      <div class="home-band-inner finale-inner">
        <div class="finale-copy">
          <h2 id="home-finale-title">
            Start building
            <br />
            with <span>Sodium</span>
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
  let dot!: HTMLSpanElement
  let thread!: SVGPathElement
  onSettled(() => startJourney(dot, thread))
  useScrollReveal(() => root, "[data-home-reveal]")
  return (
    <div class="home" ref={root}>
      <HomeHero />
      <HomeShowcase />
      <HomeExhibit />
      <HomeRequest />
      <HomeSeam />
      <HomeDirect />
      <HomeFeatures />
      <HomeFaq />
      <HomeFinale />
      <svg class="journey-thread" aria-hidden="true">
        <path ref={thread} />
      </svg>
      <span class="journey-dot" ref={dot} aria-hidden="true" data-agent-hidden hidden />
    </div>
  )
}

export { Home }
