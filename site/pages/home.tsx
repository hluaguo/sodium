import { For } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { getItem } from "@registry/registry"
import { playgrounds } from "../playgrounds"
import { useSpotlight } from "../lib/motion"
import { ArrowIcon, ArrowRightIcon, ReactIcon, SolidIcon } from "../lib/icons"
import { HomeWindow } from "./home-window"
import "./home.css"

const GALLERY = ["switch", "elastic-slider", "hold-to-confirm", "tabs", "stateful-button", "reaction-bar"]

const FEATURED = ["dynamic-island", "deal-pipeline", "spatial-gallery"].map((name) => getItem(name)!)

function Home() {
  let home: HTMLDivElement | undefined
  useSpotlight(() => home)
  return (
    <div class="home" ref={home}>
      <section class="home-hero" aria-labelledby="home-title">
        <div class="home-hero-copy" data-agent-hidden>
          <span class="home-spec">
            <span class="lib-inline">
              <ReactIcon />
              React 19
            </span>
            <span aria-hidden="true">·</span>
            <span class="lib-inline">
              <SolidIcon />
              Solid 2
            </span>
            <span aria-hidden="true">·</span>
            <span>MIT</span>
          </span>
          <h1 id="home-title" class="home-title">
            UI components for humans
            <br class="home-title-break" /> and agents.
          </h1>
          <p class="home-lede">Copy-in React and Solid components with a typed agent bridge.</p>
          <div class="home-actions">
            <a class="home-cta" href="/components">
              Explore components <ArrowRightIcon />
            </a>
            <a class="home-pill" href="/docs">
              Get started <ArrowRightIcon />
            </a>
          </div>
        </div>
        <div class="home-window-wrap">
          <HomeWindow />
        </div>
      </section>
      <section class="home-section" aria-labelledby="gallery-title">
        <header class="home-section-head" data-agent-hidden>
          <h2 id="gallery-title">Components</h2>
          <a class="home-link" href="/components">
            View all <ArrowRightIcon />
          </a>
        </header>
        <div class="gallery">
          <For each={GALLERY}>
            {(name) => {
              const item = getItem(name)!
              const defaults = Object.fromEntries((item.controls ?? []).map((c) => [c.name, c.default]))
              return (
                <div class="tile" data-spotlight>
                  <div class="tile-demo">
                    <Dynamic component={playgrounds[name].Demo} v={defaults} />
                  </div>
                  <a
                    class="tile-label"
                    href={`/components/${name}`}
                    data-vt-title={`/components/${name}`}
                    data-agent-hidden
                  >
                    {item.title} <ArrowIcon />
                  </a>
                </div>
              )
            }}
          </For>
        </div>
      </section>
      <section class="home-section" data-agent-hidden aria-labelledby="featured-title">
        <header class="home-section-head">
          <h2 id="featured-title">Blocks &amp; Motion</h2>
          <a class="home-link" href="/blocks">
            View all <ArrowRightIcon />
          </a>
        </header>
        <div class="featured-grid">
          <For each={FEATURED}>
            {(item) => (
              <a class="featured-card" data-spotlight href={`/blocks/${item.name}`}>
                <div class="featured-art" data-art={item.name} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </div>
                <strong data-vt-title={`/blocks/${item.name}`}>
                  {item.title} <ArrowIcon />
                </strong>
                <span>{item.description}</span>
              </a>
            )}
          </For>
        </div>
      </section>
    </div>
  )
}

export { Home }
