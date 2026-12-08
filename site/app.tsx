import { createEffect, createMemo, createSignal, For, Match, onSettled, Show, Switch } from "solid-js"
import { CATEGORIES, components, freeBlocks } from "@registry/registry"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import { path } from "./router"
import { ComponentPage } from "./pages/component"
import { AgentsGuide, Installation } from "./pages/guides"
import { Catalog } from "./pages/catalog"
import { Home } from "./pages/home"
import { Blocks } from "./pages/blocks"
import { BrandPage } from "./pages/brand"
import { SodiumMark } from "./lib/brand"
import { ArrowLeftIcon, ArrowRightIcon } from "./lib/icons"
import { slideIndicator, useGlide } from "./lib/motion"
import { prefetchComponent } from "./lib/docs-cache"
import { SearchPalette, SearchTrigger } from "./lib/search"
import { Toc } from "./lib/toc"

type Theme = "light" | "dark"

function readTheme(): Theme {
  const set = document.documentElement.dataset.theme
  if (set === "light" || set === "dark") return set
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

function ThemeToggle() {
  const [theme, setTheme] = createSignal<Theme>(readTheme())
  onSettled(() => {
    const sync = () => setTheme(readTheme())
    addEventListener("sodium-theme-change", sync)
    return () => removeEventListener("sodium-theme-change", sync)
  })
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
      <SodiumMark size={24} />
      <span>Sodium</span>
    </a>
  )
}

/** The four top-level destinations of the site, in the order the top bar and mobile drawer list them. */
const SECTIONS = [
  { href: "/docs", label: "Docs", match: (p: string) => p === "/docs" || p === "/docs/" || p === "/brand" || p === "/brand/" },
  { href: "/components", label: "Components", match: (p: string) => p.startsWith("/components") },
  { href: "/blocks", label: "Blocks", match: (p: string) => p.startsWith("/blocks") },
  { href: "/docs/agents", label: "Agents", match: (p: string) => p === "/docs/agents" },
]

/** A pill under the active link that slides to the next one on navigation. */
function useIndicator(nav: () => HTMLElement | undefined, indicator: () => HTMLElement | undefined) {
  onSettled(() => {
    const el = nav()!
    const update = slideIndicator(el, indicator()!)
    const onResize = () => update(true)
    const ro = new ResizeObserver(onResize)
    ro.observe(el)
    const frame = requestAnimationFrame(() => update(true))
    addEventListener("resize", onResize)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      removeEventListener("resize", onResize)
    }
  })
  createEffect(
    () => path(),
    () => {
      const n = nav()
      const i = indicator()
      if (n && i) requestAnimationFrame(() => slideIndicator(n, i, n.querySelector("[data-glide]") ? "[data-glide]" : undefined)())
    },
  )
}

/**
 * The top bar's pill rests under the current section and follows the pointer
 * (or keyboard focus) across the others, then glides home when it leaves.
 */
function TopNav() {
  let nav: HTMLElement | undefined
  let indicator: HTMLElement | undefined
  useIndicator(
    () => nav,
    () => indicator,
  )
  useGlide(
    () => nav,
    () => indicator,
  )
  return (
    <nav class="topnav" aria-label="Main" ref={nav}>
      <span class="nav-indicator" ref={indicator} aria-hidden="true" />
      <For each={SECTIONS}>
        {(s) => (
          <a href={s.href} aria-current={s.match(path()) ? "page" : undefined}>
            {s.label}
          </a>
        )}
      </For>
    </nav>
  )
}

/** Tracks whether the page has scrolled and normalized reading progress (0..1) via rAF. */
function useScrollState() {
  const [scrolled, setScrolled] = createSignal(false)
  const [progress, setProgress] = createSignal(0)
  onSettled(() => {
    let frame = 0
    const read = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const y = window.scrollY
        setScrolled(y > 4)
        const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
        setProgress(max > 240 ? Math.min(1, Math.max(0, y / max)) : 0)
      })
    }
    read()
    addEventListener("scroll", read, { passive: true })
    addEventListener("resize", read, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener("scroll", read)
      removeEventListener("resize", read)
    }
  })
  createEffect(
    () => path(),
    () => {
      requestAnimationFrame(() => {
        setScrolled(window.scrollY > 4)
        setProgress(0)
      })
    },
  )
  return { scrolled, progress }
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
      <path d="M2.5 5.5h11M2.5 10.5h11" />
    </svg>
  )
}

const PRIMITIVES = components.filter((c) => !c.block)
const COMPONENT_CATEGORIES = CATEGORIES.filter((cat) => PRIMITIVES.some((c) => c.category === cat))
const BLOCK_GROUPS = (() => {
  const raw = [...new Set(freeBlocks.map((b) => b.block!.group))]
  return [...raw.filter((g) => g === "Motion & Presentation"), ...raw.filter((g) => g !== "Motion & Presentation")]
})()

/** Small screens: sections, utilities, and contextual docs links in a bottom sheet. */
function MobileMenu(props: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const isBlockMode = () => /^\/blocks\/[\w-]+/.test(path())
  return (
    <Drawer open={props.open} onOpenChange={props.onOpenChange}>
      <DrawerContent class="mobile-menu" data-agent-hidden>
        <DrawerTitle class="sr-only">Navigation</DrawerTitle>
        <nav class="mobile-menu-nav" aria-label="Sections" onClick={(event) => (event.target as Element).closest("a") && props.onOpenChange(false)}>
          <div class="mobile-menu-sections">
            <For each={SECTIONS}>
              {(s) => (
                <a href={s.href} aria-current={s.match(path()) ? "page" : undefined}>
                  {s.label}
                </a>
              )}
            </For>
          </div>
          <div class="mobile-menu-meta">
            <a href="/llms.txt" target="_blank" class="llms-pill">
              <span class="signal-dot" aria-hidden="true" />
              llms.txt
            </a>
            <a href="/brand" class="chip-link">
              Brand kit
            </a>
          </div>
          <Show when={isBlockMode()} fallback={<ComponentSidebarLinks />}>
            <BlockSidebarLinks />
          </Show>
        </nav>
      </DrawerContent>
    </Drawer>
  )
}

function TopBar() {
  const { scrolled, progress } = useScrollState()
  const [menu, setMenu] = createSignal(false)
  return (
    <header class="topbar" data-scrolled={scrolled() ? "" : undefined} data-agent-hidden>
      <div class="topbar-inner">
        <Logo />
        <TopNav />
        <div class="topbar-end">
          <SearchTrigger class="topbar-search" />
          <a class="llms-pill" href="/llms.txt" target="_blank">
            <span class="signal-dot" aria-hidden="true" />
            llms.txt
          </a>
          <ThemeToggle />
          <button
            type="button"
            class="icon-btn menu-btn"
            aria-label="Open menu"
            aria-expanded={menu() ? "true" : "false"}
            onClick={() => setMenu(true)}
          >
            <MenuIcon />
          </button>
        </div>
      </div>
      <span
        class="topbar-progress"
        aria-hidden="true"
        data-active={scrolled() && progress() > 0 ? "" : undefined}
        style={{ transform: `scaleX(${progress()})` }}
      />
      <MobileMenu open={menu()} onOpenChange={setMenu} />
    </header>
  )
}

function ComponentSidebarLinks() {
  const active = (href: string) => path() === href
  return (
    <>
      <p class="nav-title">Getting started</p>
      <a href="/docs" aria-current={active("/docs") || active("/docs/") ? "page" : undefined}>
        Installation
      </a>
      <a href="/docs/agents" aria-current={active("/docs/agents") ? "page" : undefined}>
        Agents
      </a>
      <a href="/brand" aria-current={active("/brand") ? "page" : undefined}>
        Brand kit
      </a>
      <For each={COMPONENT_CATEGORIES}>
        {(cat) => {
          const items = PRIMITIVES.filter((c) => c.category === cat)
          return (
            <>
              <p class="nav-title">
                <span>{cat}</span>
                <span class="nav-count">{items.length}</span>
              </p>
              <For each={items}>
                {(c) => (
                  <a
                    href={`/components/${c.name}`}
                    aria-current={active(`/components/${c.name}`) ? "page" : undefined}
                    onPointerEnter={() => prefetchComponent(c.name)}
                    onFocus={() => prefetchComponent(c.name)}
                  >
                    {c.title}
                  </a>
                )}
              </For>
            </>
          )
        }}
      </For>
      <a class="sidebar-cross-link" href="/blocks">
        <span>Explore {freeBlocks.length} blocks</span>
        <ArrowRightIcon />
      </a>
    </>
  )
}

function BlockSidebarLinks() {
  const active = (href: string) => path() === href
  return (
    <>
      <a class="sidebar-back-link" href="/blocks">
        <ArrowLeftIcon />
        <span>All blocks</span>
      </a>
      <For each={BLOCK_GROUPS}>
        {(grp) => {
          const items = freeBlocks.filter((b) => b.block!.group === grp)
          return (
            <>
              <p class="nav-title">
                <span>{grp}</span>
                <span class="nav-count">{items.length}</span>
              </p>
              <For each={items}>
                {(b) => (
                  <a
                    href={`/blocks/${b.name}`}
                    aria-current={active(`/blocks/${b.name}`) ? "page" : undefined}
                    onPointerEnter={() => prefetchComponent(b.name)}
                    onFocus={() => prefetchComponent(b.name)}
                  >
                    {b.title}
                  </a>
                )}
              </For>
            </>
          )
        }}
      </For>
      <a class="sidebar-cross-link" href="/components">
        <span>Browse {PRIMITIVES.length} components</span>
        <ArrowRightIcon />
      </a>
    </>
  )
}

/** Contextual docs sidebar — never duplicates TopBar search. */
function Sidebar(props: { mode: "docs" | "blocks" }) {
  let nav: HTMLElement | undefined
  let indicator: HTMLElement | undefined
  useIndicator(
    () => nav,
    () => indicator,
  )
  const scrollActiveIntoView = () => {
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!current || !nav) return
    const top = current.offsetTop
    if (top < nav.scrollTop + 40 || top > nav.scrollTop + nav.clientHeight - 80) {
      nav.scrollTop = Math.max(0, top - nav.clientHeight / 3)
    }
  }
  onSettled(scrollActiveIntoView)
  createEffect(
    () => [path(), props.mode] as const,
    () => {
      requestAnimationFrame(scrollActiveIntoView)
    },
  )
  return (
    <div class="sidebar-wrap" data-agent-hidden>
      <nav class="sidebar" aria-label={props.mode === "blocks" ? "Blocks" : "Docs"} ref={nav}>
        <span class="nav-indicator" ref={indicator} aria-hidden="true" />
        <Show when={props.mode === "blocks"} fallback={<ComponentSidebarLinks />}>
          <BlockSidebarLinks />
        </Show>
      </nav>
    </div>
  )
}

function Footer() {
  return (
    <footer class="footer" data-agent-hidden>
      <div class="footer-inner">
        <a href="/" class="footer-brand" aria-label="Sodium home">
          <SodiumMark size={20} />
          <span class="footer-brand-name">Sodium</span>
        </a>
        <p class="footer-note">
          MIT components and blocks on <a href="https://ui-sdk.dev">ui-sdk</a>, for <a href="https://react.dev">React</a> and{" "}
          <a href="https://www.solidjs.com">Solid</a>.
        </p>
        <nav class="footer-links" aria-label="Footer">
          <For each={SECTIONS}>{(s) => <a href={s.href}>{s.label}</a>}</For>
          <a href="/brand">Brand kit</a>
          <a href="/llms.txt" target="_blank">
            llms.txt
          </a>
        </nav>
      </div>
    </footer>
  )
}

function App() {
  const componentName = createMemo(() => path().match(/^\/components\/([\w-]+)\/?$/)?.[1])
  const blockName = createMemo(() => path().match(/^\/blocks\/([\w-]+)\/?$/)?.[1])
  const isHome = () => path() === "/"
  const isBlocksIndex = () => path() === "/blocks" || path() === "/blocks/"
  const isBrand = () => path() === "/brand" || path() === "/brand/"
  const isCatalog = () => path() === "/components" || path() === "/components/"
  const isFullWidth = () => isHome() || isBlocksIndex() || isBrand() || isCatalog()

  return (
    <div class="shell" data-sd-shell="">
      <TopBar />
      <SearchPalette />

      <Show
        when={!isFullWidth()}
        fallback={
          <main class="main-home">
            <Switch fallback={<Home />}>
              <Match when={isCatalog()}>
                <Catalog />
              </Match>
              <Match when={isBlocksIndex()}>
                <Blocks />
              </Match>
              <Match when={isBrand()}>
                <BrandPage />
              </Match>
            </Switch>
          </main>
        }
      >
        <div class={["layout", { "layout-block": Boolean(blockName()) }]}>
          <Sidebar mode={blockName() ? "blocks" : "docs"} />
          <main class="main">
            <Switch fallback={<NotFound />}>
              <Match when={path() === "/docs" || path() === "/docs/"}>
                <Installation />
              </Match>
              <Match when={path() === "/docs/agents"}>
                <AgentsGuide />
              </Match>
              <Match when={componentName()}>{(name) => <ComponentPage name={name()} />}</Match>
              <Match when={blockName()}>{(name) => <ComponentPage name={name()} />}</Match>
            </Switch>
          </main>
          <Toc />
        </div>
      </Show>

      <Footer />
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
