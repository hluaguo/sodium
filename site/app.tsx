import {
  lazy,
  Loading,
  Errored,
  For,
  createEffect,
  createMemo,
  createSignal,
  Match,
  onSettled,
  Show,
  Switch,
} from "solid-js"
import { path, RouteAnchor } from "./router"
import { GitHubLink } from "./lib/github"
import { REPOSITORY } from "./lib/repository"
import { SodiumMark } from "./lib/brand"
import { SearchIcon } from "./lib/icons"
import { prefersReducedMotion, useSegmentedIndicator } from "./lib/motion"
import { isFrames, SECTIONS } from "./lib/nav-sections"
import { prefetchComponent } from "./lib/prefetch"
import { SearchPalette, SearchTrigger } from "./lib/search"
import { modLabel } from "./lib/keys"
import { theme, toggleSiteTheme } from "./lib/theme"
import { dismissStarInvite, SiteToaster } from "./lib/notify"
import { trackRecentPages } from "./lib/recent"
import { applyHead, pageMeta, warmStructuredData } from "./lib/head"
import { WorkingWordmark } from "./lib/working-wordmark"
import "./pages/navigation.css"

const GuidePage = lazy(() => import("./pages/guides").then((m) => ({ default: m.GuidePage })))
const ComponentPage = lazy(() => import("./pages/component").then((m) => ({ default: m.ComponentPage })))
const Library = lazy(() => import("./pages/library"))
const Frames = lazy(() => import("./pages/frames"))
const Catalog = lazy(() => import("./pages/catalog").then((m) => ({ default: m.Catalog })))
const Home = lazy(() => import("./pages/home").then((m) => ({ default: m.Home })))
const Blocks = lazy(() => import("./pages/blocks").then((m) => ({ default: m.Blocks })))
const Primitives = lazy(() => import("./pages/primitives").then((m) => ({ default: m.Primitives })))
const Templates = lazy(() => import("./pages/templates").then((m) => ({ default: m.Templates })))
const Recipes = lazy(() => import("./pages/recipes").then((m) => ({ default: m.Recipes })))
const Playground = lazy(() => import("./pages/playground").then((m) => ({ default: m.Playground })))
const WorkPage = lazy(() => import("./pages/playground").then((m) => ({ default: m.WorkPage })))
const RecipePage = lazy(() => import("./pages/recipes").then((m) => ({ default: m.RecipePage })))
const BrandPage = lazy(() => import("./pages/brand").then((m) => ({ default: m.BrandPage })))
const Sidebar = lazy(() => import("./lib/sidebar"))
const Toc = lazy(() => import("./lib/toc").then((m) => ({ default: m.Toc })))
const MobileMenu = lazy(() => import("./lib/mobile-menu"))
const NotFound = lazy(() => import("./lib/not-found"))

const prefetchedRoutes = new Set<string>()

function preloadRoute(href: string): Promise<unknown> {
  const clean = href.split(/[?#]/, 1)[0]!.replace(/\/+$/, "") || "/"
  if (clean === "/") return Home.preload()
  if (clean === "/library") return Library.preload()
  if (isFrames(clean)) return Frames.preload()
  if (clean === "/components") return Catalog.preload()
  if (clean === "/blocks") return Blocks.preload()
  if (clean === "/templates") return Templates.preload()
  if (clean === "/primitives") return Primitives.preload()
  if (clean === "/recipes" || clean.startsWith("/recipes/")) return Recipes.preload()
  if (clean === "/playground") return Playground.preload()
  if (clean.startsWith("/playground/")) return WorkPage.preload()
  if (clean === "/brand") return BrandPage.preload()
  if (clean === "/docs" || clean.startsWith("/docs/"))
    return Promise.all([GuidePage.preload(), Sidebar.preload(), Toc.preload()])
  const itemMatch = clean.match(/^\/(?:components|blocks|templates)\/([\w-]+)$/)
  if (itemMatch) {
    prefetchComponent(itemMatch[1]!)
    return Promise.all([ComponentPage.preload(), Sidebar.preload(), Toc.preload()])
  }
  return Promise.all([NotFound.preload(), Sidebar.preload(), Toc.preload()])
}

function prefetchRoute(href: string) {
  warmStructuredData()
  const clean = href.split(/[?#]/, 1)[0]!.replace(/\/+$/, "") || "/"
  if (prefetchedRoutes.has(clean)) return
  prefetchedRoutes.add(clean)
  void preloadRoute(clean).catch(() => {
    prefetchedRoutes.delete(clean)
  })
}

function ThemeToggle() {
  function revealTheme(button: HTMLButtonElement) {
    if (
      prefersReducedMotion() ||
      !document.startViewTransition ||
      !CSS.supports("selector(:active-view-transition-type(theme))")
    ) {
      toggleSiteTheme()
      return
    }

    const { left, top, width, height } = button.getBoundingClientRect()
    const x = left + width / 2
    const y = top + height / 2
    const transition = document.startViewTransition(() => {
      document.documentElement.style.setProperty("--theme-origin", `${x}px ${y}px`)
      transition.types.add("theme")
      toggleSiteTheme()
    })
  }

  return (
    <button
      class="icon-btn theme-toggle"
      onClick={(event) => revealTheme(event.currentTarget)}
      aria-label={theme() === "dark" ? "Use light theme" : "Use dark theme"}
    >
      <svg
        data-visible={theme() === "light" ? "true" : "false"}
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        aria-hidden="true"
      >
        <path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7Z" stroke-linejoin="round" />
      </svg>
      <svg
        data-visible={theme() === "dark" ? "true" : "false"}
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="3" />
        <path d="M8 1.5v1.5m0 10v1.5M1.5 8H3m10 0h1.5M3.4 3.4l1 1m7.2 7.2 1 1m0-9.2-1 1m-7.2 7.2-1 1" />
      </svg>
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

function SiteChrome() {
  const [menu, setMenu] = createSignal(false)
  const [menuRequested, setMenuRequested] = createSignal(false)
  let nav: HTMLElement | undefined
  let active: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => nav,
    () => active,
    path,
    '[aria-current="page"]',
  )
  const warmMenu = () => void MobileMenu.preload().catch(() => {})
  const openMenu = () => {
    setMenuRequested(true)
    setMenu(true)
  }
  onSettled(() => {
    const narrow = matchMedia("(max-width: 1023px)")
    const closeWideMenu = () => {
      if (!narrow.matches) setMenu(false)
    }
    narrow.addEventListener("change", closeWideMenu)
    return () => narrow.removeEventListener("change", closeWideMenu)
  })
  return (
    <header class="site-chrome" data-agent-hidden>
      <div class="site-bar">
        <Logo />
        <nav class="site-nav" aria-label="Main" ref={nav}>
          <span class="nav-indicator" aria-hidden="true" ref={active} />
          <For each={SECTIONS}>
            {(section) => (
              <a href={section.href} aria-current={section.match(path()) ? "page" : undefined}>
                {section.label}
              </a>
            )}
          </For>
        </nav>
        <div class="site-tools">
          <SearchTrigger>
            <SearchIcon />
            <kbd>{modLabel}K</kbd>
          </SearchTrigger>
          <GitHubLink />
          <ThemeToggle />
          <button
            type="button"
            class="icon-btn menu-trigger"
            aria-label="Open menu"
            aria-expanded={menu() ? "true" : "false"}
            onPointerEnter={warmMenu}
            onFocus={warmMenu}
            onPointerDown={warmMenu}
            onClick={openMenu}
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
      </div>
      <Show when={menuRequested()}>
        <Loading>
          <MobileMenu open={menu()} onOpenChange={setMenu} />
        </Loading>
      </Show>
    </header>
  )
}

function Footer() {
  return (
    <footer class="footer" data-agent-hidden>
      <WorkingWordmark />
      <div class="footer-inner">
        <p class="footer-note">UI and motion for humans and agents.</p>
        <nav class="footer-links" aria-label="Footer">
          <a href={REPOSITORY} target="_blank" rel="noopener" onClick={dismissStarInvite}>
            GitHub
          </a>
          <a href="/recipes">Recipes</a>
          <a href="/playground">Playground</a>
          <a href="/library">Library</a>
          <a href="/frames/">Frames</a>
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
  const meta = createMemo(() => pageMeta(path()))
  trackRecentPages((href) => href !== "/" && meta()?.path === href)
  createEffect(meta, applyHead)
  onSettled(() => {
    const warm = (target: EventTarget | null) => {
      const link = (target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null
      if (!link || link.target || link.hasAttribute("download")) return
      const href = link.getAttribute("href")
      if (!href || !href.startsWith("/") || isFrames(href) || /\.(json|md|txt|svg)$/.test(href)) return
      prefetchRoute(href)
    }
    const onPointer = (event: PointerEvent) => warm(event.target)
    const onFocus = (event: FocusEvent) => warm(event.target)
    document.addEventListener("pointerover", onPointer, { passive: true })
    document.addEventListener("focusin", onFocus, { passive: true })
    const idle = typeof requestIdleCallback === "function" ? requestIdleCallback(() => warmStructuredData()) : undefined
    return () => {
      if (idle !== undefined && typeof cancelIdleCallback === "function") cancelIdleCallback(idle)
      document.removeEventListener("pointerover", onPointer)
      document.removeEventListener("focusin", onFocus)
    }
  })
  const section = () => {
    switch (meta()?.kind) {
      case "component":
        return "components"
      case "block":
        return "blocks"
      case "template":
        return "templates"
      default:
        return "docs"
    }
  }
  const isHome = () => path() === "/"
  const isBlocksIndex = () => path() === "/blocks" || path() === "/blocks/"
  const isBrand = () => path() === "/brand" || path() === "/brand/"
  const isCatalog = () => path() === "/components" || path() === "/components/"
  const isPrimitives = () => path() === "/primitives" || path() === "/primitives/"
  const isTemplatesIndex = () => path() === "/templates" || path() === "/templates/"
  const isFramesPage = () => meta()?.kind === "frames" || meta()?.kind === "frame"
  const isFullWidth = () =>
    isHome() ||
    meta()?.kind === "library" ||
    isFramesPage() ||
    isBlocksIndex() ||
    isBrand() ||
    isCatalog() ||
    isPrimitives() ||
    isTemplatesIndex() ||
    meta()?.kind === "playground" ||
    meta()?.kind === "recipes" ||
    meta()?.kind === "recipe"

  return (
    <div class="shell" data-sd-shell="">
      <SiteChrome />
      <SearchPalette />
      <SiteToaster />

      <Errored
        fallback={(_error, reset) => (
          <main>
            <button type="button" onClick={() => reset()}>
              Retry page
            </button>
          </main>
        )}
      >
        <Loading fallback={<main class="route-loading" aria-busy="true" />}>
          <Show
            when={!isFullWidth()}
            fallback={
              <>
                <main class={["main-home", { "main-home-landing": isHome() }]}>
                  <Switch fallback={<Home />}>
                    <Match when={meta()?.kind === "library"}>
                      <Library />
                    </Match>
                    <Match when={isFramesPage()}>
                      <Frames />
                    </Match>
                    <Match when={isCatalog()}>
                      <Catalog />
                    </Match>
                    <Match when={isBlocksIndex()}>
                      <Blocks />
                    </Match>
                    <Match when={isBrand()}>
                      <BrandPage />
                    </Match>
                    <Match when={isPrimitives()}>
                      <Primitives />
                    </Match>
                    <Match when={isTemplatesIndex()}>
                      <Templates />
                    </Match>
                    <Match when={meta()?.work} keyed>
                      {(work) => <WorkPage work={work} />}
                    </Match>
                    <Match when={meta()?.kind === "playground"}>
                      <Playground />
                    </Match>
                    <Match when={meta()?.kind === "recipes"}>
                      <Recipes />
                    </Match>
                    <Match when={meta()?.recipe} keyed>
                      {(recipe) => <RecipePage recipe={recipe} />}
                    </Match>
                  </Switch>
                </main>
                <Footer />
              </>
            }
          >
            <div class={["layout", { "layout-block": Boolean(meta()?.item?.showcase) }]}>
              <Sidebar mode={section()} />
              <main class="main">
                <Switch fallback={<NotFound />}>
                  <Match when={meta()?.guide}>{(guide) => <GuidePage guide={guide()} />}</Match>
                  <Match when={meta()?.item} keyed>
                    {(item) => <ComponentPage item={item} />}
                  </Match>
                </Switch>
              </main>
              <Toc />
              <Footer />
            </div>
          </Show>
          <RouteAnchor />
        </Loading>
      </Errored>
    </div>
  )
}

export { App }
