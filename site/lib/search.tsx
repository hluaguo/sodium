import { createMemo, createSignal, For, onSettled, Show } from "solid-js"
import { installPrompt } from "@registry/agent-docs"
import { components, FRAMEWORK_INFO } from "@registry/registry"
import { COMPONENT_FAMILIES, familyItems, itemHref, MOTION_GROUP, TEMPLATES } from "./discovery"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
  type CommandData,
  type CommandDataItem,
} from "@/components/ui/command"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { navigate, path } from "../router"
import { DOC_GUIDES } from "../pages/guides"
import { prefetchComponent } from "./docs-cache"
import { framework, setFramework } from "./framework"
import { readTheme, theme, toggleSiteTheme } from "./theme"
import { tokenSystem } from "./token-system"
import { pageCommands, runPageShortcut } from "./commands"
import { isMac, isSiteShortcut, modLabel } from "./keys"
import { notifyCopy, notifyUndoable } from "./notify"
import { recent } from "./recent"

/**
 * Site search: a single ⌘K palette built from Sodium's own Dialog and Command.
 * Every page, component, block and global preference lives here — never
 * duplicated in sidebars or page chrome.
 */

type Entry = { href: string; title: string; detail: string; kind: string; keywords: string[] }

const GUIDES: Entry[] = [
  ...DOC_GUIDES.map(({ href, title, detail, group, keywords }) => ({
    href,
    title,
    detail,
    kind: "Guide",
    keywords: ["docs", group, ...keywords],
  })),
  {
    href: "/components",
    title: "All components",
    detail: "Browse the component catalog",
    kind: "Catalog",
    keywords: ["catalog", "gallery", "index"],
  },
  {
    href: "/blocks",
    title: "All blocks",
    detail: "Application screens and motion",
    kind: "Catalog",
    keywords: ["screens", "showcase", "motion"],
  },
  {
    href: "/templates",
    title: "All templates",
    detail: "Complete pages composed from blocks",
    kind: "Catalog",
    keywords: ["templates", "pages", "portfolio", "layout", "site"],
  },
  {
    href: "/primitives",
    title: "All primitives",
    detail: "Headless behaviors behind components and blocks",
    kind: "Catalog",
    keywords: ["primitives", "headless", "hooks", "utilities", "lib", "behavior"],
  },
]

const RESOURCES: Entry[] = [
  {
    href: "/brand",
    title: "Brand kit",
    detail: "Marks, lockups, typography and color",
    kind: "Brand",
    keywords: ["logo", "brand", "svg"],
  },
]

const hrefOf = itemHref

const COMPONENT_GROUPS = COMPONENT_FAMILIES.map((category) => ({
  category,
  entries: familyItems(category).map<Entry>((c) => ({
    href: hrefOf(c),
    title: c.title,
    detail: c.description,
    kind: c.category,
    keywords: [c.name, c.category, category, "component"],
  })),
}))

const BLOCK_ENTRIES: Entry[] = components
  .filter((c) => c.block && c.layer !== "template")
  .map((c) => ({
    href: hrefOf(c),
    title: c.title,
    detail: c.description,
    kind: c.block!.group,
    keywords: [c.name, "block", c.block!.group, ...c.block!.features],
  }))

const TEMPLATE_ENTRIES: Entry[] = TEMPLATES.map((c) => ({
  href: hrefOf(c),
  title: c.title,
  detail: c.description,
  kind: "Template",
  keywords: [c.name, "template", "page", ...c.block!.features],
}))

const toItem = (entry: Entry): CommandDataItem => ({ value: entry.href, label: entry.title, keywords: entry.keywords })

const STATIC_ENTRIES = [
  ...GUIDES,
  ...RESOURCES,
  ...COMPONENT_GROUPS.flatMap((g) => g.entries),
  ...BLOCK_ENTRIES,
  ...TEMPLATE_ENTRIES,
]
const META = new Map(STATIC_ENTRIES.map((e) => [e.href, e]))
const ITEM_HREF = /^\/(?:components|blocks|templates)\/([\w-]+)$/

/** Whether an href is a page the palette knows, for the recent-pages list. */
const isKnownPage = (href: string) => META.has(href)

type Meta = { detail: string; key?: string }

const [open, setOpen] = createSignal(false)
const [initialQuery, setInitialQuery] = createSignal("")
const [query, setQuery] = createSignal("")

/** Opens the palette, optionally already searching for something. */
function openSearch(query = "") {
  setInitialQuery(query)
  setQuery(query)
  setOpen(true)
}

function closeSearch() {
  setOpen(false)
  setInitialQuery("")
  setQuery("")
}

const promptFor = (name: string) => installPrompt(name, location.origin, framework(), tokenSystem())

const setupPrompt = () => {
  const fw = framework()
  return `Read ${location.origin}/llms.txt. This project uses ${fw === "react" ? "React 19" : "Solid 2"}. Set up Sodium (theme first), then add the components you need from its ${fw} registry, following the rules in that file.`
}

function SearchPalette() {
  onSettled(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault()
        if (open()) closeSearch()
        else openSearch()
        return
      }
      if (open()) return
      // The page's own keys first: on a catalog, "/" filters the collection in place.
      if (runPageShortcut(event)) return
      if ((event.key === "/" || event.key === "?") && isSiteShortcut(event)) {
        event.preventDefault()
        setOpen(true)
      }
    }
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  })

  const [highlighted, setHighlighted] = createSignal<string | null>(null)

  const quickActions = createMemo(() => {
    const fw = framework()
    const nextFw = fw === "react" ? "solid" : "react"
    const dark = theme() === "dark"
    return [
      {
        value: `action:framework:${nextFw}`,
        label: `Show code in ${FRAMEWORK_INFO[nextFw].label}`,
        detail: `Code, prompts and install links switch from ${FRAMEWORK_INFO[fw].label}`,
        keywords: ["framework", "react", "solid", "switch", "code"],
      },
      {
        value: "action:theme",
        label: dark ? "Use light theme" : "Use dark theme",
        detail: dark ? "Switch the site to light" : "Switch the site to dark",
        keywords: ["theme", "dark", "light", "mode", "appearance", "toggle"],
      },
      {
        value: "action:prompt",
        label: `Copy ${FRAMEWORK_INFO[fw].label} setup prompt`,
        detail: "Paste into your coding agent to install Sodium",
        keywords: ["copy", "prompt", "agent", "install", "llms", "setup"],
      },
      {
        value: "action:llms",
        label: "Open llms.txt",
        detail: "The index agents read, in a new tab",
        keywords: ["llms", "agent", "markdown", "index"],
      },
    ]
  })

  const commandItems = createMemo(() =>
    pageCommands().map((c) => ({
      value: `page:${c.id}`,
      label: c.label,
      keywords: c.keywords,
      detail: c.detail,
      key: c.key,
    })),
  )

  const meta = createMemo(() => {
    const map = new Map<string, Meta>()
    for (const e of STATIC_ENTRIES) map.set(e.href, { detail: e.detail })
    for (const a of quickActions()) map.set(a.value, { detail: a.detail })
    for (const c of commandItems()) map.set(c.value, { detail: c.detail, key: c.key })
    return map
  })

  const strip = (items: { value: string; label: string; keywords?: string[] }[]): CommandDataItem[] =>
    items.map(({ value, label, keywords }) => ({ value, label, keywords }))

  const here = () => path().replace(/\/$/, "") || "/"

  const data = createMemo<CommandData>(() =>
    [
      { type: "group" as const, label: "This page", items: strip(commandItems()) },
      { type: "group" as const, label: "Docs", items: GUIDES.map(toItem) },
      { type: "group" as const, label: "Resources", items: RESOURCES.map(toItem) },
      { type: "group" as const, label: "Actions", items: strip(quickActions()) },
      ...COMPONENT_GROUPS.map((g) => ({ type: "group" as const, label: g.category, items: g.entries.map(toItem) })),
      {
        type: "group" as const,
        label: "Application blocks",
        items: BLOCK_ENTRIES.filter((entry) => entry.kind !== MOTION_GROUP).map(toItem),
      },
      {
        type: "group" as const,
        label: MOTION_GROUP,
        items: BLOCK_ENTRIES.filter((entry) => entry.kind === MOTION_GROUP).map(toItem),
      },
      { type: "group" as const, label: "Templates", items: TEMPLATE_ENTRIES.map(toItem) },
    ].filter((group) => group.items.length),
  )

  // Before anything is typed, show only what fits this moment: the page's own
  // commands, where you've just been, and the few global actions.
  const suggestions = createMemo<CommandData>(() => {
    const current = here()
    const recentItems = recent()
      .filter((href) => href !== current && META.has(href))
      .slice(0, 4)
      .map((href) => toItem(META.get(href)!))
    const goTo = GUIDES.filter((g) => g.href !== current && !recent().includes(g.href)).slice(
      0,
      recentItems.length ? 3 : 5,
    )
    return [
      { type: "group" as const, label: "This page", items: strip(commandItems()) },
      { type: "group" as const, label: "Recent", items: recentItems },
      { type: "group" as const, label: "Actions", items: strip(quickActions()) },
      { type: "group" as const, label: "Go to", items: goTo.map(toItem) },
    ].filter((group) => group.items.length)
  })

  let list: HTMLDivElement | undefined
  const toTop = () => requestAnimationFrame(() => list?.scrollTo({ top: 0 }))

  const run = (value: string | null, event?: Event) => {
    if (!value) return
    closeSearch()
    const item = value.match(ITEM_HREF)
    const mod = event instanceof KeyboardEvent || event instanceof MouseEvent ? event.metaKey || event.ctrlKey : false
    if (item && mod) {
      const title = META.get(value)?.title ?? item[1]
      notifyCopy(promptFor(item[1]), `Copied install prompt for ${title}`)
      return
    }
    if (value.startsWith("page:")) {
      pageCommands()
        .find((c) => `page:${c.id}` === value)
        ?.run()
      return
    }
    if (value === "action:theme") {
      toggleSiteTheme()
      notifyUndoable(`${readTheme() === "dark" ? "Dark" : "Light"} theme on`, toggleSiteTheme)
      return
    }
    if (value.startsWith("action:framework:")) {
      const previous = framework()
      const next = value.endsWith("solid") ? "solid" : "react"
      setFramework(next)
      notifyUndoable(`Code now shows ${FRAMEWORK_INFO[next].label}`, () => setFramework(previous))
      return
    }
    if (value === "action:prompt") {
      notifyCopy(setupPrompt(), `Copied ${FRAMEWORK_INFO[framework()].label} setup prompt`)
      return
    }
    if (value === "action:llms") {
      window.open("/llms.txt", "_blank", "noopener")
      return
    }
    navigate(value)
  }

  const highlightKind = () => {
    // Before the highlight first moves, the top suggestion is the one Enter runs.
    const firstSuggestion = () => {
      const group = suggestions()[0]
      const item = group && typeof group === "object" && "items" in group ? group.items?.[0] : undefined
      return item && typeof item === "object" && "value" in item ? String(item.value) : null
    }
    const value = highlighted() ?? (query().trim() ? null : firstSuggestion())
    if (!value) return null
    if (ITEM_HREF.test(value)) return "item"
    if (value.startsWith("action:") || value.startsWith("page:")) return "action"
    return "page"
  }

  return (
    <Dialog
      open={open()}
      onOpenChange={(next) => {
        if (next) setOpen(true)
        else closeSearch()
      }}
    >
      <DialogContent class="site-search" showClose={false} data-agent-hidden>
        <DialogTitle class="sr-only">Search Sodium</DialogTitle>
        <Command
          items={data()}
          emptyItems={suggestions()}
          defaultQuery={initialQuery()}
          onAction={(value, details) => run(value, details?.event)}
          onQueryChange={(next) => {
            setQuery(next)
            toTop()
          }}
          onValueChange={(value) => {
            setHighlighted(value)
            const match = value?.match(ITEM_HREF)
            if (match) prefetchComponent(match[1])
          }}
        >
          <div class="site-search-field">
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <circle cx="8.5" cy="8.5" r="5" />
              <path d="m12.5 12.5 4 4" />
            </svg>
            <CommandInput
              aria-label="Search pages, components, blocks and actions"
              placeholder="Search or run a command…"
            />
            <kbd class="site-search-esc">esc</kbd>
          </div>
          <CommandEmpty class="site-search-empty">
            <Show when={query().trim()}>
              <p>
                No results for “<strong>{query().trim()}</strong>”
              </p>
              <p class="site-search-hint">Try a component like “dialog”, a family like “Selection”, or “theme”.</p>
            </Show>
          </CommandEmpty>
          <CommandList class="site-search-list" ref={list}>
            {(state) => <SearchItems items={state.items} meta={meta()} />}
          </CommandList>
          <footer class="site-search-foot" aria-hidden="true">
            <span>
              <kbd>↑</kbd>
              <kbd>↓</kbd> Move
            </span>
            <span>
              <kbd>↵</kbd> {highlightKind() === "action" ? "Run" : "Open"}
            </span>
            <Show when={highlightKind() === "item"}>
              <span>
                <kbd>{modLabel.trim()}↵</kbd> Copy install prompt
              </span>
            </Show>
          </footer>
        </Command>
      </DialogContent>
    </Dialog>
  )
}

function SearchItems(props: { items: CommandData; meta: ReadonlyMap<string, Meta> }) {
  return (
    <For each={props.items}>
      {(entry) => {
        if (typeof entry === "string") return null
        if ("type" in entry) {
          if (entry.type !== "group") return null
          return (
            <CommandGroup>
              <CommandGroupLabel>{entry.label}</CommandGroupLabel>
              <SearchItems items={entry.items} meta={props.meta} />
            </CommandGroup>
          )
        }
        const info = () => props.meta.get(entry.value)
        return (
          <CommandItem value={entry.value} label={entry.label} keywords={entry.keywords} class="site-search-item">
            <CommandItemText class="site-search-title">{entry.label}</CommandItemText>
            <span class="site-search-detail">{info()?.detail}</span>
            <Show when={info()?.key}>{(key) => <kbd class="site-search-key">{key()}</kbd>}</Show>
          </CommandItem>
        )
      }}
    </For>
  )
}

/** The single global search trigger, living only in the top bar. */
function SearchTrigger(props: { class?: string; compact?: boolean }) {
  return (
    <button
      type="button"
      class={["search-trigger", props.class, { compact: props.compact }]}
      onClick={() => openSearch()}
      aria-label="Search Sodium"
      aria-keyshortcuts={isMac ? "Meta+K" : "Control+K"}
    >
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <circle cx="8.5" cy="8.5" r="5" />
        <path d="m12.5 12.5 4 4" />
      </svg>
      <span class="search-trigger-label">Search</span>
      <kbd>{isMac ? "⌘K" : "Ctrl K"}</kbd>
    </button>
  )
}

export { isKnownPage, openSearch, SearchPalette, SearchTrigger }
