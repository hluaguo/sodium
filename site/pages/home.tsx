import { createSignal, onSettled } from "solid-js"
import { HomeHero } from "./home-hero"
import { HomeFeatures } from "./home-features"
import { HomeMcp } from "./home-mcp"
import { HomeFaq } from "./home-faq"
import { HomeShowcase, HomeExhibit } from "./home-exhibit"
import { useHomePointer, useScrollReveal, createLinearizer, selectHomeText } from "../lib/home-feel"
import { ArrowRightIcon } from "../lib/icons"
import { framework } from "../lib/framework"
import { FRAMEWORK_INFO } from "@registry/registry"
import { copyText } from "../lib/clipboard"
import { CheckIcon, CopyIcon } from "../lib/copy"
import "./home.css"

function HomeFinale() {
  let root: HTMLElement | undefined
  let commandEl: HTMLElement | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  const [copied, setCopied] = createSignal(false)
  const attempts = createLinearizer()
  const command = () =>
    `npm install ${FRAMEWORK_INFO[framework()].packages.filter((p) => p.startsWith("@ui-sdk/")).join(" ")}`
  useHomePointer(() => root)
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
    <section
      class="home-band home-finale"
      data-tone="contrast"
      data-agent-hidden
      aria-labelledby="home-finale-title"
      ref={root}
    >
      <div class="home-band-inner finale-inner">
        <div class="finale-pile" aria-hidden="true">
          <div class="finale-object finale-slider">
            <span>Volume</span>
            <div>
              <i />
            </div>
            <small>65%</small>
          </div>
          <div class="finale-object finale-deploy">
            <span>Deploy</span>
            <i>✓</i>
          </div>
          <div class="finale-object finale-metric">
            <span>Completed runs</span>
            <b>1,284</b>
            <div>
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
          <div class="finale-object finale-radial">
            <span>Workspace actions</span>
            <div>
              <b>+</b>
              <i>↗</i>
              <i>⌕</i>
              <i>□</i>
            </div>
          </div>
          <div class="finale-object finale-dock">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" />
            </svg>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M3 6h7l2 3h9v11H3z" />
            </svg>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0" />
            </svg>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M4 6h16M4 12h16M4 18h16M8 3v6M16 9v6M10 15v6" />
            </svg>
          </div>
          <div class="finale-object finale-archive">
            <span>Archive draft</span>
            <i>Undo</i>
          </div>
        </div>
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
      <HomeMcp />
      <HomeFaq />
      <HomeFinale />
    </div>
  )
}

export { Home }
