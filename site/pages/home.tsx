import { For } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { getItem } from "@registry/registry"
import { playgrounds } from "../playgrounds"
import { ArrowRightIcon } from "../lib/icons"
import { HomeWindow } from "./home-window"
import "./home.css"

const GALLERY = ["switch", "elastic-slider", "hold-to-confirm", "tabs", "stateful-button", "reaction-bar"]

function Home() {
  return (
    <div class="home">
      <section class="home-hero" aria-labelledby="home-title">
        <div class="home-hero-copy" data-agent-hidden>
          <h1 id="home-title" class="home-title">UI components for humans<br class="home-title-break" /> and agents.</h1>
          <p class="home-lede">Copy-in React and Solid components with a typed agent bridge.</p>
          <div class="home-actions">
            <a class="home-cta" href="/components">Explore components <ArrowRightIcon /></a>
            <a class="home-pill" href="/docs">Get started</a>
          </div>
        </div>
        <div class="home-window-wrap">
          <HomeWindow />
        </div>
      </section>
      <section class="home-section" aria-labelledby="gallery-title">
        <header class="home-section-head" data-agent-hidden>
          <h2 id="gallery-title">Components</h2>
          <a class="home-link" href="/components">View all <ArrowRightIcon /></a>
        </header>
        <div class="gallery">
          <For each={GALLERY}>
            {(name) => {
              const item = getItem(name)!
              const defaults = Object.fromEntries((item.controls ?? []).map((c) => [c.name, c.default]))
              return (
                <div class="tile">
                  <div class="tile-demo">
                    <Dynamic component={playgrounds[name].Demo} v={defaults} />
                  </div>
                  <a class="tile-label" href={`/components/${name}`} data-vt-title={`/components/${name}`} data-agent-hidden>
                    {item.title} <ArrowRightIcon />
                  </a>
                </div>
              )
            }}
          </For>
        </div>
      </section>
    </div>
  )
}

export { Home }
