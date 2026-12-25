import { lazy, Loading, Errored, createEffect, createMemo, Match, onSettled, Show, Switch } from "solid-js"
import { path, RouteAnchor } from "./router"
import { REPOSITORY } from "./lib/repository"
import { isFrames } from "./lib/nav-sections"
import { isShelf } from "./lib/shelf"
import { itemId } from "./lib/add-command"
import { prefetchComponent } from "./lib/prefetch"
import { SearchPalette } from "./lib/search"
import { SiteChrome } from "./site-chrome"
import { dismissStarInvite, SiteToaster } from "./lib/notify"
import { trackRecentPages } from "./lib/recent"
import { applyHead, pageMeta, warmStructuredData } from "./lib/head"
import { WorkingWordmark } from "./lib/working-wordmark"

const BenchList = lazy(() => import("./lib/bench-list"))
const Sidebar = lazy(() => import("./lib/sidebar"))
const Toc = lazy(() => import("./lib/toc").then((m) => ({ default: m.Toc })))

async function beside<T>(page: Promise<T>, ...parts: { preload: () => Promise<unknown> }[]) {
  const [loaded] = await Promise.all([page, ...parts.map((part) => part.preload())])
  return loaded
}

const GuidePage = lazy(() =>
  beside(
    import("./pages/guides").then((m) => ({ default: m.GuidePage })),
    Sidebar,
    Toc,
  ),
)
const ComponentPage = lazy(() =>
  beside(
    import("./pages/component").then((m) => ({ default: m.ComponentPage })),
    BenchList,
  ),
)
const PrimitivePage = lazy(() => beside(import("./pages/primitive"), BenchList))
const Shelf = lazy(() => import("./pages/shelf"))
const Frames = lazy(() => beside(import("./pages/frames"), BenchList))
const Home = lazy(() => import("./pages/home").then((m) => ({ default: m.Home })))
const Recipes = lazy(() => import("./pages/recipes").then((m) => ({ default: m.Recipes })))
const Playground = lazy(() => import("./pages/playground").then((m) => ({ default: m.Playground })))
const WorkPage = lazy(() => import("./pages/playground").then((m) => ({ default: m.WorkPage })))
const RecipePage = lazy(() => import("./pages/recipes").then((m) => ({ default: m.RecipePage })))
const BrandPage = lazy(() => import("./pages/brand").then((m) => ({ default: m.BrandPage })))
const FixPage = lazy(() => import("./pages/fix").then((m) => ({ default: m.FixPage })))
const SolidPage = lazy(() => import("./pages/solid").then((m) => ({ default: m.SolidPage })))
const NotFound = lazy(() => beside(import("./lib/not-found"), Sidebar, Toc))

const prefetchedRoutes = new Set<string>()

function preloadRoute(href: string): Promise<unknown> {
  const clean = href.split(/[?#]/, 1)[0]!.replace(/\/+$/, "") || "/"
  if (clean === "/") return Home.preload()
  if (isShelf(clean)) return Shelf.preload()
  if (isFrames(clean)) return Frames.preload()
  if (clean === "/recipes" || clean.startsWith("/recipes/")) return Recipes.preload()
  if (clean === "/playground") return Playground.preload()
  if (clean.startsWith("/playground/")) return WorkPage.preload()
  if (clean === "/brand") return BrandPage.preload()
  if (clean === "/fix") return FixPage.preload()
  if (clean === "/solid") return SolidPage.preload()
  if (clean === "/docs" || clean.startsWith("/docs/")) return GuidePage.preload()
  if (clean.startsWith("/primitives/")) return PrimitivePage.preload()
  const itemMatch = clean.match(/^\/(?:components|blocks|templates)\/([\w-]+)$/)
  if (itemMatch) {
    prefetchComponent(itemMatch[1]!)
    return ComponentPage.preload()
  }
  return NotFound.preload()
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

function App(props: { first: () => Element | null }) {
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
  const kind = () => meta()?.kind
  const benchId = createMemo(() => {
    const { item, frame } = meta() ?? {}
    return item ? itemId(item.name) : frame && "frame:" + frame.id
  })
  const isDocs = () => !meta() || kind() === "guide"

  return (
    <div class="shell" data-sd-shell="">
      <SiteChrome path={path()} />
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
        <Loading fallback={props.first() ?? <main class="route-loading" aria-busy="true" />}>
          <Switch
            fallback={
              <>
                <main class={["main-home", { "main-home-landing": kind() === "home" }]}>
                  <Switch fallback={<Home />}>
                    <Match when={isShelf(path())}>
                      <Shelf />
                    </Match>
                    <Match when={kind() === "frames"}>
                      <Frames />
                    </Match>
                    <Match when={kind() === "brand"}>
                      <BrandPage />
                    </Match>
                    <Match when={kind() === "fix"}>
                      <FixPage />
                    </Match>
                    <Match when={kind() === "solid"}>
                      <SolidPage />
                    </Match>
                    <Match when={meta()?.work} keyed>
                      {(work) => <WorkPage work={work} />}
                    </Match>
                    <Match when={kind() === "playground"}>
                      <Playground />
                    </Match>
                    <Match when={kind() === "recipes"}>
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
            <Match when={benchId()}>
              {(id) => (
                <>
                  <div class="bench">
                    <BenchList id={id()} />
                    <main class="main">
                      <Switch fallback={<Frames piece />}>
                        <Match when={kind() === "primitive" && meta()!.item} keyed>
                          {(item) => <PrimitivePage item={item} />}
                        </Match>
                        <Match when={meta()?.item} keyed>
                          {(item) => <ComponentPage item={item} />}
                        </Match>
                      </Switch>
                    </main>
                  </div>
                  <Footer />
                </>
              )}
            </Match>
            <Match when={isDocs()}>
              <div class="layout">
                <Sidebar />
                <main class="main">
                  <Show when={meta()?.guide} fallback={<NotFound />}>
                    {(guide) => <GuidePage guide={guide()} />}
                  </Show>
                </main>
                <Toc />
                <Footer />
              </div>
            </Match>
          </Switch>
          <RouteAnchor />
        </Loading>
      </Errored>
    </div>
  )
}

export { App }
