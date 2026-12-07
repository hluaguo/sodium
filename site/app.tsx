import { createEffect, createSignal, For, Match, onSettled, Show, Switch } from "solid-js"
import { CATEGORIES, components } from "@registry/registry"
import { path } from "./router"
import { ComponentPage } from "./pages/component"
import { AgentsGuide, ComponentsIndex, Installation } from "./pages/guides"
import { Home } from "./pages/home"
import { Blocks } from "./pages/blocks"
import { Pricing } from "./pages/pricing"
import { slideIndicator } from "./lib/motion"
import { prefetchComponent } from "./lib/docs-cache"

type Theme = "light" | "dark"

function readTheme(): Theme {
  const set = document.documentElement.dataset.theme
  if (set === "light" || set === "dark") return set
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

function ThemeToggle() {
  const [theme, setTheme] = createSignal<Theme>(readTheme())
  const toggle = () => {
    const next: Theme = theme() === "dark" ? "light" : "dark"
    document.documentElement.dataset.theme = next
    setTheme(next)
    try {
      localStorage.setItem("sodium-theme", next)
    } catch {}
  }
  return (
    <button class="icon-btn theme-toggle" onClick={toggle} aria-label={theme() === "dark" ? "Use light theme" : "Use dark theme"}>
      <Show
        when={theme() === "dark"}
        fallback={
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7Z" stroke-linejoin="round" />
          </svg>
        }
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
          <circle cx="8" cy="8" r="3" />
          <path d="M8 1.5v1.5m0 10v1.5M1.5 8H3m10 0h1.5M3.4 3.4l1 1m7.2 7.2 1 1m0-9.2-1 1m-7.2 7.2-1 1" />
        </svg>
      </Show>
    </button>
  )
}

function Logo() {
  return (
    <a href="/" class="logo" aria-label="Sodium home">
      <span class="element" aria-hidden="true">
        Na
      </span>
      <span>Sodium</span>
    </a>
  )
}

/** A pill under the active link that slides to the next one on navigation. */
function useIndicator(nav: () => HTMLElement | undefined, indicator: () => HTMLElement | undefined) {
  onSettled(() => {
    const update = slideIndicator(nav()!, indicator()!)
    const onResize = () => update(true)
    const frame = requestAnimationFrame(() => update(true))
    addEventListener("resize", onResize)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener("resize", onResize)
    }
  })
  createEffect(
    () => path(),
    () => {
      const n = nav()
      const i = indicator()
      if (n && i) requestAnimationFrame(() => slideIndicator(n, i)())
    },
  )
}

function Sidebar() {
  const active = (href: string) => path() === href
  let nav: HTMLElement | undefined
  let indicator: HTMLElement | undefined
  useIndicator(
    () => nav,
    () => indicator,
  )
  return (
    <nav class="sidebar" aria-label="Docs" data-agent-hidden ref={nav}>
      <span class="nav-indicator" ref={indicator} aria-hidden="true" />
      <p class="nav-title">Getting started</p>
      <a href="/docs" aria-current={active("/docs") ? "page" : undefined}>
        Installation
      </a>
      <a href="/docs/agents" aria-current={active("/docs/agents") ? "page" : undefined}>
        Agents
      </a>
      <a href="/llms.txt" target="_blank">
        llms.txt <span class="ext">↗</span>
      </a>
      <For each={CATEGORIES}>
        {(cat) => (
          <>
            <p class="nav-title">{cat}</p>
            <For each={components.filter((c) => c.category === cat)}>
            {(c) => (
              <a
                href={`/${c.block ? "blocks" : "components"}/${c.name}`}
                aria-current={active(`/${c.block ? "blocks" : "components"}/${c.name}`) ? "page" : undefined}
                onPointerEnter={() => prefetchComponent(c.name)}
                onFocus={() => prefetchComponent(c.name)}
              >
                {c.title}
              </a>
            )}
            </For>
          </>
        )}
      </For>
    </nav>
  )
}

function TopNav() {
  let nav: HTMLElement | undefined
  let indicator: HTMLElement | undefined
  useIndicator(
    () => nav,
    () => indicator,
  )
  return (
    <nav class="topnav" aria-label="Main" ref={nav}>
      <span class="nav-indicator" ref={indicator} aria-hidden="true" />
      <a href="/docs" aria-current={path() === "/docs" || path() === "/docs/" ? "page" : undefined}>
        Docs
      </a>
      <a href="/components" aria-current={path().startsWith("/components") ? "page" : undefined}>
        Components
      </a>
      <a href="/docs/agents" aria-current={path() === "/docs/agents" ? "page" : undefined}>
        Agents
      </a>
      <a href="/blocks" aria-current={path().startsWith("/blocks") ? "page" : undefined}>
        Blocks
      </a>
      <a href="/pricing" aria-current={/^\/pricing\/?$/.test(path()) ? "page" : undefined}>
        Pricing
      </a>
    </nav>
  )
}

function App() {
  const componentName = () => path().match(/^\/components\/([\w-]+)\/?$/)?.[1]
  const isHome = () => path() === "/"
  const isBlocks = () => /^\/blocks(?:\/|$)/.test(path())
  const isPricing = () => /^\/pricing\/?$/.test(path())

  return (
    <div class="shell">
      <header class="topbar" data-agent-hidden>
        <Logo />
        <TopNav />
        <div class="topbar-end">
          <a class="llms-pill" href="/llms.txt" target="_blank">
            llms.txt
          </a>
          <ThemeToggle />
        </div>
      </header>

      <Show
        when={!isHome() && !isPricing() && !isBlocks()}
        fallback={
          <main class="main-home">
            <Switch fallback={<Home />}>
              <Match when={isPricing()}><Pricing /></Match>
              <Match when={isBlocks()}><Blocks /></Match>
            </Switch>
          </main>
        }
      >
        <div class="layout">
          <Sidebar />
          <main class="main">
            <Switch fallback={<NotFound />}>
              <Match when={path() === "/docs" || path() === "/docs/"}>
                <Installation />
              </Match>
              <Match when={path() === "/docs/agents"}>
                <AgentsGuide />
              </Match>
              <Match when={path() === "/components" || path() === "/components/"}>
                <ComponentsIndex />
              </Match>
              <Match when={componentName()}>{(name) => <ComponentPage name={name()} />}</Match>
            </Switch>
          </main>
        </div>
      </Show>

      <footer class="footer" data-agent-hidden>
        <span class="footer-brand">
          <span class="element element-sm" aria-hidden="true">
            Na
          </span>
          Sodium · MIT components & blocks · built on <a href="https://ui-sdk.dev">ui-sdk</a>, for <a href="https://react.dev">React</a> and{" "}
          <a href="https://www.solidjs.com">Solid</a>
        </span>
        <span class="muted">Component docs have a Markdown twin at /r/&lt;framework&gt;/&lt;name&gt;.md</span>
      </footer>
    </div>
  )
}

function NotFound() {
  return (
    <article class="doc">
      <h1>Page not found</h1>
      <p class="lede">
        <a href="/">Go home</a> or <a href="/components">browse components</a>.
      </p>
    </article>
  )
}

export { App }
