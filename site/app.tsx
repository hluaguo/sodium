import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/solid/collapsible"
import {
  lazy,
  Loading,
  Errored,
  createEffect,
  createMemo,
  createSignal,
  For,
  Match,
  onSettled,
  Show,
  Switch,
} from "solid-js"
import { itemHref, type RegistryItem } from "./lib/catalog.ts"
import { recipes } from "@registry/recipes"
import {
  BLOCK_GROUPS,
  COMPONENT_FAMILIES,
  CATALOG_COMPONENTS,
  orderedBlocks,
  blockItems,
  familyItems,
  PRIMITIVES,
  TEMPLATES,
} from "./lib/discovery"
import { DialogTrigger } from "@ui-sdk/solid/dialog"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { FloatingDock, FloatingDockContent } from "@/components/ui/floating-dock"
import { path } from "./router"

import { GUIDE_GROUPS, GUIDE_META } from "./lib/guide-list"

import { SavedExamples } from "./lib/saved-examples"
import { GitHubLink } from "./lib/github"
import { REPOSITORY } from "./lib/repository"
import { SodiumMark } from "./lib/brand"
import { ArrowLeftIcon, ReactIcon, SolidIcon, UiSdkIcon } from "./lib/icons"
import { prefersReducedMotion, slideIndicator, useGlide } from "./lib/motion"
import { prefetchComponent } from "./lib/prefetch"
import { openSearch, SearchPalette, SearchTrigger } from "./lib/search"
import { DockGlyph } from "./lib/site-dock"
import { theme, toggleSiteTheme } from "./lib/theme"
import { dismissStarInvite, SiteToaster } from "./lib/notify"
import { trackRecentPages } from "./lib/recent"
import { suggestPages } from "./lib/suggest"
import { Toc } from "./lib/toc"
import { applyHead, pageMeta } from "./lib/seo"
import "./pages/navigation.css"

const GuidePage = lazy(() => import("./pages/guides").then((m) => ({ default: m.GuidePage })))
const ComponentPage = lazy(() => import("./pages/component").then((m) => ({ default: m.ComponentPage })))
const Catalog = lazy(() => import("./pages/catalog").then((m) => ({ default: m.Catalog })))
const Home = lazy(() => import("./pages/home").then((m) => ({ default: m.Home })))
const Blocks = lazy(() => import("./pages/blocks").then((m) => ({ default: m.Blocks })))
const Primitives = lazy(() => import("./pages/primitives").then((m) => ({ default: m.Primitives })))
const StarterPage = lazy(() => import("./pages/starter").then((m) => ({ default: m.StarterPage })))
const Templates = lazy(() => import("./pages/templates").then((m) => ({ default: m.Templates })))
const Recipes = lazy(() => import("./pages/recipes").then((m) => ({ default: m.Recipes })))
const RecipePage = lazy(() => import("./pages/recipes").then((m) => ({ default: m.RecipePage })))
const BrandPage = lazy(() => import("./pages/brand").then((m) => ({ default: m.BrandPage })))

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
      class="icon-btn theme-toggle chrome-glass"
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
    <a href="/" class="logo chrome-glass" aria-label="Sodium home">
      <SodiumMark size={24} />
      <span>Sodium</span>
    </a>
  )
}

const SECTIONS = [
  {
    href: "/primitives",
    label: "Primitives",
    shortLabel: "Prims",
    icon: "primitives",
    match: (p: string) => p.startsWith("/primitives"),
  },
  {
    href: "/components",
    label: "Components",
    shortLabel: "Comps",
    icon: "components",
    match: (p: string) => p.startsWith("/components"),
  },
  {
    href: "/blocks",
    label: "Blocks",
    shortLabel: "Blocks",
    icon: "blocks",
    match: (p: string) => p.startsWith("/blocks"),
  },
  {
    href: "/templates",
    label: "Templates",
    shortLabel: "Pages",
    icon: "templates",
    match: (p: string) => p.startsWith("/templates"),
  },
  {
    href: "/docs",
    label: "Docs",
    shortLabel: "Docs",
    icon: "docs",
    match: (p: string) => p === "/docs" || p.startsWith("/docs/") || p === "/recipes" || p.startsWith("/recipes/"),
  },
] as const

function GuideLinkGroups() {
  return (
    <For each={GUIDE_GROUPS}>
      {(group) => (
        <div class="guide-link-group" role="group" aria-label={group}>
          <div class="nav-title">{group}</div>
          <For each={GUIDE_META.filter((guide) => guide.group === group)}>
            {(guide) => (
              <a href={guide.href} aria-current={path().replace(/\/$/, "") === guide.href ? "page" : undefined}>
                {guide.title}
              </a>
            )}
          </For>
        </div>
      )}
    </For>
  )
}

function useIndicator(nav: () => HTMLElement | undefined, indicator: () => HTMLElement | undefined) {
  onSettled(() => {
    const el = nav()!
    const pill = indicator()!
    const onResize = () => slideIndicator(el, pill, el.querySelector("[data-glide]") ? "[data-glide]" : undefined)(true)
    const ro = new ResizeObserver(onResize)
    ro.observe(el)
    const content = el.querySelector(".sidebar-content")
    if (content) ro.observe(content)
    let live = true
    void document.fonts.ready.then(() => live && onResize())
    const frame = requestAnimationFrame(onResize)
    addEventListener("resize", onResize)
    el.addEventListener("transitionend", onResize)
    return () => {
      live = false
      cancelAnimationFrame(frame)
      ro.disconnect()
      removeEventListener("resize", onResize)
      el.removeEventListener("transitionend", onResize)
    }
  })
  createEffect(
    () => path(),
    () => {
      const n = nav()
      const i = indicator()
      if (!n || !i) return
      const frame = requestAnimationFrame(() => {
        if (!n.querySelector("[data-glide]")) slideIndicator(n, i)()
      })
      return () => cancelAnimationFrame(frame)
    },
  )
}

function MobileMenu(props: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const collection = createMemo(() => {
    const match = path().match(/^\/(components|blocks|templates)\/[^/]+/)
    return match?.[1] as "components" | "blocks" | "templates" | undefined
  })
  let local: HTMLDivElement | undefined
  createEffect(
    () => props.open,
    (open) => {
      if (open)
        requestAnimationFrame(() => {
          local?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", behavior: "instant" })
        })
    },
  )
  return (
    <DialogContent class="mobile-menu chrome-glass" data-agent-hidden>
      <DialogTitle class="mobile-menu-title">Navigation</DialogTitle>
      <nav
        class="mobile-menu-nav"
        aria-label="Sections"
        onClick={(event) => (event.target as Element).closest("a") && props.onOpenChange(false)}
      >
        <div class="mobile-menu-sections" role="group" aria-label="Main sections">
          <For each={SECTIONS}>
            {(section) => (
              <a href={section.href} aria-current={section.match(path()) ? "page" : undefined}>
                {section.label}
              </a>
            )}
          </For>
        </div>
        <Show
          when={collection()}
          fallback={
            <div class="mobile-menu-guides" role="group" aria-label="Docs guides">
              <GuideLinkGroups />
            </div>
          }
        >
          <div class="mobile-collection-nav sidebar" ref={local} role="group" aria-label="Collection navigation">
            <CollectionLinks mode={collection()!} />
          </div>
        </Show>
        <div class="mobile-menu-meta">
          <a href="/starter" class="chip-link">
            Project starter
          </a>
          <a href="/brand" class="chip-link">
            Brand kit
          </a>
        </div>
      </nav>
    </DialogContent>
  )
}

function SiteChrome() {
  const [menu, setMenu] = createSignal(false)
  const [tucked, setTucked] = createSignal(false)
  let chrome!: HTMLElement
  const reveal = () => setTucked(false)
  createEffect(
    () => [path(), menu()] as const,
    ([pathname, open]) => {
      reveal()
      if (pathname === "/" || open) return
      let edge = Math.max(0, scrollY)
      const dock = chrome.querySelector<HTMLElement>(".site-dock")
      const scroll = () => {
        const top = Math.max(0, scrollY)
        if (top > 80 && Math.abs(top - edge) < 24) return
        setTucked(top > 80 && top > edge && !dock?.matches(":has(:focus-visible)"))
        edge = top
      }
      const approach = (event: PointerEvent) => {
        if (event.pointerType === "mouse" && !event.buttons && event.clientY >= innerHeight - 8) reveal()
      }
      dock?.addEventListener("focusin", reveal)
      window.addEventListener("scroll", scroll, { passive: true })
      window.addEventListener("pointermove", approach, { passive: true })
      return () => {
        dock?.removeEventListener("focusin", reveal)
        window.removeEventListener("scroll", scroll)
        window.removeEventListener("pointermove", approach)
      }
    },
  )
  const destinations = SECTIONS.map((section) => ({
    ...section,
    id: section.href,
    icon: <DockGlyph icon={section.icon} />,
  }))
  onSettled(() => {
    const narrow = matchMedia("(max-width: 960px)")
    const closeWideMenu = () => {
      if (!narrow.matches) setMenu(false)
    }
    narrow.addEventListener("change", closeWideMenu)
    return () => narrow.removeEventListener("change", closeWideMenu)
  })
  return (
    <header
      ref={chrome}
      class="site-chrome"
      data-agent-hidden
      data-compact={path() !== "/" ? "" : undefined}
      data-tucked={tucked() ? "" : undefined}
    >
      <Logo />
      <div class="site-tools">
        <SavedExamples />
        <GitHubLink />
        <ThemeToggle />
      </div>
      <Dialog open={menu()} onOpenChange={setMenu}>
        <Show when={tucked()}>
          <button
            type="button"
            class="dock-handle"
            aria-label="Show navigation"
            title="Show navigation"
            onClick={(event) => {
              reveal()
              if (event.detail === 0) chrome.querySelector<HTMLElement>(".site-dock a")?.focus({ preventScroll: true })
            }}
          />
        </Show>
        <FloatingDock
          mode="navigation"
          class="site-dock chrome-glass"
          label="Main"
          items={destinations}
          value={SECTIONS.find((section) => section.match(path()))?.href}
        >
          <span class="dock-divider" aria-hidden="true" />
          <SearchTrigger>
            <FloatingDockContent icon={<DockGlyph icon="search" />} label="Search" shortLabel="Search" />
          </SearchTrigger>
          <DialogTrigger data-sd-dock-item="" class="dock-menu-trigger" aria-label="Open menu">
            <FloatingDockContent icon={<DockGlyph icon="menu" />} label="Menu" shortLabel="Menu" />
          </DialogTrigger>
        </FloatingDock>
        <MobileMenu open={menu()} onOpenChange={setMenu} />
      </Dialog>
    </header>
  )
}

function SidebarGroup(props: { title: string; items: RegistryItem[] }) {
  const href = itemHref
  const active = () => props.items.some((item) => path().replace(/\/$/, "") === href(item))
  const [expanded, setExpanded] = createSignal(() => active())
  createEffect(
    () => [path(), active()] as const,
    ([, isActive]) => {
      setExpanded(isActive)
    },
  )
  return (
    <Collapsible class="sidebar-group" open={expanded()} onOpenChange={setExpanded}>
      <CollapsibleTrigger class="sidebar-group-toggle">
        <span>{props.title}</span>
        <span class="nav-count" aria-hidden="true">
          {props.items.length}
        </span>
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m6 4 4 4-4 4" />
        </svg>
      </CollapsibleTrigger>
      <CollapsiblePanel class="sidebar-disclosure">
        <div class="sidebar-group-links">
          <For each={props.items}>
            {(item) => (
              <a
                href={href(item)}
                aria-current={path().replace(/\/$/, "") === href(item) ? "page" : undefined}
                onPointerEnter={() => prefetchComponent(item.name)}
                onFocus={() => prefetchComponent(item.name)}
              >
                {item.title}
              </a>
            )}
          </For>
        </div>
      </CollapsiblePanel>
    </Collapsible>
  )
}

function GuideSidebarLinks() {
  return (
    <>
      <GuideLinkGroups />
      <div class="sidebar-collections" role="group" aria-label="Collections">
        <a href="/primitives">
          Primitives <span class="nav-count">{PRIMITIVES.length}</span>
        </a>
        <a href="/components">
          Components <span class="nav-count">{CATALOG_COMPONENTS.length}</span>
        </a>
        <a href="/blocks">
          Blocks <span class="nav-count">{orderedBlocks.length}</span>
        </a>
        <a href="/templates">
          Templates <span class="nav-count">{TEMPLATES.length}</span>
        </a>
        <a href="/recipes">
          Recipes <span class="nav-count">{recipes.length}</span>
        </a>
      </div>
    </>
  )
}

function CollectionLinks(props: { mode: "docs" | "components" | "blocks" | "templates" }) {
  return (
    <Switch fallback={<GuideSidebarLinks />}>
      <Match when={props.mode === "components"}>
        <a class="sidebar-back-link" href="/components">
          <ArrowLeftIcon />
          <span>All components</span>
        </a>
        <For each={COMPONENT_FAMILIES}>{(family) => <SidebarGroup title={family} items={familyItems(family)} />}</For>
      </Match>
      <Match when={props.mode === "blocks"}>
        <a class="sidebar-back-link" href="/blocks">
          <ArrowLeftIcon />
          <span>All blocks</span>
        </a>
        <For each={BLOCK_GROUPS}>{(group) => <SidebarGroup title={group} items={blockItems(group)} />}</For>
      </Match>
      <Match when={props.mode === "templates"}>
        <a class="sidebar-back-link" href="/templates">
          <ArrowLeftIcon />
          <span>All templates</span>
        </a>
        <SidebarGroup title="Pages" items={TEMPLATES} />
      </Match>
    </Switch>
  )
}

function Sidebar(props: { mode: "docs" | "components" | "blocks" | "templates" }) {
  let nav: HTMLElement | undefined
  let pill: HTMLSpanElement | undefined
  useIndicator(
    () => nav,
    () => pill,
  )
  useGlide(
    () => nav,
    () => pill,
  )
  const scrollActiveIntoView = () => {
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!current || !nav) return
    const top = current.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop
    if (top < nav.scrollTop + 40 || top > nav.scrollTop + nav.clientHeight - 80) {
      nav.scrollTop = Math.max(0, top - nav.clientHeight / 3)
    }
  }
  onSettled(() => {
    scrollActiveIntoView()
    const wrap = nav?.parentElement
    const layout = wrap?.parentElement
    if (!wrap || !layout) return
    let available = ""
    const updateClearance = () => {
      const top = Number.parseFloat(getComputedStyle(wrap).top)
      const next = `${Math.max(0, layout.getBoundingClientRect().bottom - top)}px`
      if (next === available) return
      available = next
      layout.style.setProperty("--layout-remaining", next)
    }
    updateClearance()
    const observer = new ResizeObserver(updateClearance)
    observer.observe(layout)
    addEventListener("scroll", updateClearance, { passive: true })
    addEventListener("resize", updateClearance, { passive: true })
    return () => {
      observer.disconnect()
      removeEventListener("scroll", updateClearance)
      removeEventListener("resize", updateClearance)
    }
  })
  createEffect(
    () => [path(), props.mode] as const,
    () => {
      requestAnimationFrame(scrollActiveIntoView)
    },
  )
  return (
    <div class="sidebar-wrap" data-agent-hidden>
      <nav
        class="sidebar"
        aria-label={
          props.mode === "blocks"
            ? "Blocks"
            : props.mode === "templates"
              ? "Templates"
              : props.mode === "components"
                ? "Components"
                : "Docs"
        }
        ref={nav}
      >
        <span class="nav-indicator sidebar-glide" aria-hidden="true" ref={pill} />
        <div class="sidebar-content">
          <CollectionLinks mode={props.mode} />
        </div>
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
          MIT components and blocks on{" "}
          <a href="https://ui-sdk.dev" class="lib-link">
            <UiSdkIcon />
            <span>UI SDK</span>
          </a>
          , for{" "}
          <a href="https://react.dev" class="lib-link">
            <ReactIcon />
            <span>React</span>
          </a>{" "}
          and{" "}
          <a href="https://www.solidjs.com" class="lib-link">
            <SolidIcon />
            <span>Solid</span>
          </a>
          .
        </p>
        <nav class="footer-links" aria-label="Footer">
          <a href={REPOSITORY} target="_blank" rel="noopener" onClick={dismissStarInvite}>
            GitHub
          </a>
          <a href="/recipes">Recipes</a>
          <a href="/starter">Project starter</a>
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
  const isFullWidth = () =>
    isHome() ||
    isBlocksIndex() ||
    isBrand() ||
    isCatalog() ||
    isPrimitives() ||
    isTemplatesIndex() ||
    meta()?.kind === "recipes" ||
    meta()?.kind === "recipe" ||
    meta()?.kind === "starter"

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
        <Loading fallback={<main aria-busy="true" />}>
          <Show
            when={!isFullWidth()}
            fallback={
              <main class={["main-home", { "main-home-landing": isHome() }]}>
                <Switch fallback={<Home />}>
                  <Match when={isCatalog()}>
                    <Catalog />
                  </Match>
                  <Match when={isBlocksIndex()}>
                    <Blocks />
                  </Match>
                  <Match when={meta()?.kind === "starter"}>
                    <StarterPage />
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
                  <Match when={meta()?.kind === "recipes"}>
                    <Recipes />
                  </Match>
                  <Match when={meta()?.recipe} keyed>
                    {(recipe) => <RecipePage recipe={recipe} />}
                  </Match>
                </Switch>
              </main>
            }
          >
            <div class={["layout", { "layout-block": Boolean(meta()?.item?.block) }]}>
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
            </div>
          </Show>
        </Loading>
      </Errored>
      <Footer />
    </div>
  )
}

function NotFound() {
  const matches = createMemo(() => suggestPages(path().replace(/\/$/, "").split("/").pop() ?? ""))
  return (
    <article class="doc not-found">
      <h1>Page not found</h1>
      <Show
        when={matches().length}
        fallback={
          <p class="lede">
            <button type="button" class="link-button" onClick={() => openSearch()}>
              Search Sodium
            </button>
            , <a href="/components">browse components</a> or <a href="/">go home</a>.
          </p>
        }
      >
        <p class="lede">Did you mean:</p>
        <ul class="not-found-suggestions">
          <For each={matches()}>
            {(match) => (
              <li>
                <a href={match.href}>
                  <strong>{match.title}</strong>
                  <span>{match.detail}</span>
                </a>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </article>
  )
}

export { App }
