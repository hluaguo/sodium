import { createSignal, onSettled } from "solid-js"
import { HomeHero } from "./home-hero"
import { HomeFeatures } from "./home-features"
import { HomeFaq } from "./home-faq"
import { HomeShowcase, HomeExhibit } from "./home-exhibit"
import { useScrollReveal, createLinearizer, selectHomeText } from "../lib/home-feel"
import { ArrowRightIcon } from "../lib/icons"
import { framework } from "../lib/framework"
import { FRAMEWORK_INFO } from "@registry/registry"
import { copyText } from "../lib/clipboard"
import { CheckIcon, CopyIcon } from "../lib/copy"
import "./home.css"

function HomeFinale() {
  let commandEl: HTMLElement | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  const [copied, setCopied] = createSignal(false)
  const attempts = createLinearizer()
  const command = () =>
    `npm install ${FRAMEWORK_INFO[framework()].packages.filter((p) => p.startsWith("@ui-sdk/")).join(" ")}`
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
    <section class="home-band home-finale" data-tone="contrast" data-agent-hidden aria-labelledby="home-finale-title">
      <div class="home-band-inner finale-inner">
        <div class="finale-copy">
          <h2 id="home-finale-title">Start building</h2>
          <a class="home-cta finale-cta" href="/docs">
            Get started <ArrowRightIcon />
          </a>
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
