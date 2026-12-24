import { createEffect, createSignal, For, lazy, Loading, onSettled, Show } from "solid-js"
import { startBarDot } from "./lib/bar-dot"
import { basket, pieces } from "./lib/basket"
import { SodiumMark } from "./lib/brand"
import { BasketIcon, SearchIcon } from "./lib/icons"
import { SECTIONS } from "./lib/nav-sections"
import { passed, setSlot, tint } from "./lib/page-tools"
import { SearchTrigger } from "./lib/search"
import "./pages/navigation.css"

const SiteMenu = lazy(() => import("./lib/site-menu"))
const BasketPanel = lazy(() => import("./lib/basket-panel"))
type Panel = "basket" | "menu"

export function SiteChrome(props: { path: string }) {
  const [panel, setPanel] = createSignal<Panel>()
  const [ready, setReady] = createSignal(false)
  let root!: HTMLElement
  let bar!: HTMLDivElement
  let live!: HTMLDivElement
  let dot!: HTMLSpanElement
  const triggers = {} as Record<Panel, HTMLButtonElement>
  const count = () => basket().length
  const toggle = (name: Panel) => setPanel((open) => (open === name ? undefined : name))
  const warmMenu = () => void SiteMenu.preload().catch(() => {})
  createEffect(
    () => props.path,
    () => {
      setPanel(undefined)
    },
  )
  onSettled(() => {
    const events = new AbortController()
    const { signal } = events
    setSlot(live)
    setReady(true)
    const stopDot = startBarDot(bar, dot)
    document.addEventListener(
      "pointerdown",
      ({ target }) => {
        if (!root.contains(target as Node)) setPanel(undefined)
      },
      { signal },
    )
    root.addEventListener(
      "keydown",
      (event) => {
        const open = panel()
        if (event.key !== "Escape" || !open) return
        event.preventDefault()
        setPanel(undefined)
        triggers[open].focus()
      },
      { signal },
    )
    root.addEventListener(
      "focusout",
      ({ relatedTarget }) => {
        if (relatedTarget && !root.contains(relatedTarget as Node)) setPanel(undefined)
      },
      { signal },
    )
    return () => {
      events.abort()
      stopDot()
      setSlot(undefined)
    }
  })
  return (
    <header
      class="site-chrome"
      data-agent-hidden
      ref={root}
      style={{ "--bar-ground": tint()?.ground, "--bar-ink": tint()?.ink }}
      onClick={(event) => {
        if ((event.target as Element).closest(".bar-panel a")) setPanel(undefined)
      }}
    >
      <div class="site-bar" ref={bar} data-passed={passed() ? "" : undefined}>
        <a href="/" class="logo" aria-label="Sodium home">
          <span class="logo-mark">
            <SodiumMark size={28} />
          </span>
          <span class="logo-word">Sodium</span>
        </a>
        <div class="bar-middle">
          <nav class="site-nav" aria-label="Main">
            <For each={SECTIONS}>
              {(section) => (
                <a href={section.href} aria-current={section.match(props.path) ? "page" : undefined}>
                  {section.label}
                </a>
              )}
            </For>
          </nav>
          <div class="bar-live" ref={live} />
        </div>
        <div class="site-tools">
          <SearchTrigger>
            <SearchIcon />
          </SearchTrigger>
          <button
            type="button"
            class="bar-button basket-trigger"
            ref={(el) => (triggers.basket = el)}
            aria-label={count() ? `Basket, ${pieces(count())}` : "Basket"}
            aria-expanded={panel() === "basket" ? "true" : "false"}
            aria-controls="basket"
            onClick={() => toggle("basket")}
          >
            <BasketIcon />
            <Show when={count()}>
              <span class="basket-count">{count()}</span>
            </Show>
          </button>
          <button
            type="button"
            class="bar-button"
            ref={(el) => (triggers.menu = el)}
            aria-label="Menu"
            aria-expanded={panel() === "menu" ? "true" : "false"}
            aria-controls="site-menu"
            onPointerEnter={warmMenu}
            onFocus={warmMenu}
            onClick={() => toggle("menu")}
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M2.5 6.5h15M2.5 13.5h15" />
            </svg>
          </button>
        </div>
        <span class="bar-dot" ref={dot} aria-hidden="true" />
      </div>
      <Show when={ready()}>
        <Loading>
          <BasketPanel open={panel() === "basket"} trigger={() => triggers.basket} />
        </Loading>
      </Show>
      <Show when={panel() === "menu"}>
        <Loading>
          <SiteMenu />
        </Loading>
      </Show>
    </header>
  )
}
