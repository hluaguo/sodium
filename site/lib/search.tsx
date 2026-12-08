import { createMemo, createSignal, For, onSettled } from "solid-js"
import { components, FRAMEWORK_INFO } from "@registry/registry"
import { COMPONENT_FAMILIES, familyItems, MOTION_GROUP } from "./discovery"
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
import { navigate } from "../router"
import { DOC_GUIDES } from "../pages/guides"
import { prefetchComponent } from "./docs-cache"
import { framework, setFramework } from "./framework"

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
    keywords: ["catalog", "gallery", "index", "primitives"],
  },
  {
    href: "/blocks",
    title: "All blocks",
    detail: "Application screens and motion",
    kind: "Catalog",
    keywords: ["templates", "screens", "showcase", "motion"],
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

const hrefOf = (c: (typeof components)[number]) => `/${c.block ? "blocks" : "components"}/${c.name}`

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
  .filter((c) => c.block)
  .map((c) => ({
    href: hrefOf(c),
    title: c.title,
    detail: c.description,
    kind: c.block!.group,
    keywords: [c.name, "block", c.block!.group, ...c.block!.features],
  }))

const toItem = (entry: Entry): CommandDataItem => ({ value: entry.href, label: entry.title, keywords: entry.keywords })

const STATIC_ENTRIES = [...GUIDES, ...RESOURCES, ...COMPONENT_GROUPS.flatMap((g) => g.entries), ...BLOCK_ENTRIES]
const META = new Map(STATIC_ENTRIES.map((e) => [e.href, e]))

const [open, setOpen] = createSignal(false)

function openSearch() {
  setOpen(true)
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null
  return !!el?.closest?.("input, textarea, select, [contenteditable=''], [contenteditable='true']")
}

function toggleSiteTheme() {
  const current =
    document.documentElement.dataset.theme === "dark" ||
    (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches)
      ? "dark"
      : "light"
  const next = current === "dark" ? "light" : "dark"
  document.documentElement.dataset.theme = next
  try {
    localStorage.setItem("sodium-theme", next)
  } catch {}
  window.dispatchEvent(new CustomEvent("sodium-theme-change", { detail: next }))
}

function SearchPalette() {
  onSettled(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen((v) => !v)
      } else if (event.key === "/" && !open() && !isTyping(event.target)) {
        event.preventDefault()
        setOpen(true)
      }
    }
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  })

  const data = createMemo<CommandData>(() => {
    const nextFw = framework() === "react" ? "solid" : "react"
    const actions: CommandDataItem[] = [
      {
        value: `action:framework:${nextFw}`,
        label: `Switch code examples to ${FRAMEWORK_INFO[nextFw].label}`,
        keywords: ["framework", "react", "solid", "switch", "code"],
      },
      {
        value: "action:theme",
        label: "Toggle light / dark theme",
        keywords: ["theme", "dark", "light", "mode", "appearance"],
      },
      {
        value: "action:prompt",
        label: `Copy ${FRAMEWORK_INFO[framework()].label} agent setup prompt`,
        keywords: ["copy", "prompt", "agent", "install", "llms"],
      },
      {
        value: "action:llms",
        label: "Open llms.txt index",
        keywords: ["llms", "agent", "markdown", "index"],
      },
    ]
    return [
      { type: "group", label: "Docs", items: GUIDES.map(toItem) },
      { type: "group", label: "Resources", items: RESOURCES.map(toItem) },
      { type: "group", label: "Quick actions", items: actions },
      ...COMPONENT_GROUPS.map((g) => ({ type: "group" as const, label: g.category, items: g.entries.map(toItem) })),
      {
        type: "group",
        label: "Application blocks",
        items: BLOCK_ENTRIES.filter((entry) => entry.kind !== MOTION_GROUP).map(toItem),
      },
      {
        type: "group",
        label: MOTION_GROUP,
        items: BLOCK_ENTRIES.filter((entry) => entry.kind === MOTION_GROUP).map(toItem),
      },
    ]
  })

  let list: HTMLDivElement | undefined
  const toTop = () => requestAnimationFrame(() => list?.scrollTo({ top: 0 }))

  const run = (value: string | null) => {
    if (!value) return
    setOpen(false)
    if (value === "action:theme") {
      toggleSiteTheme()
      return
    }
    if (value.startsWith("action:framework:")) {
      setFramework(value.endsWith("solid") ? "solid" : "react")
      return
    }
    if (value === "action:prompt") {
      const fw = framework()
      const text = `Read ${location.origin}/llms.txt. This project uses ${fw === "react" ? "React 19" : "Solid 2"}. Set up Sodium (theme first), then add the components you need from its ${fw} registry, following the rules in that file.`
      void navigator.clipboard?.writeText(text)
      return
    }
    if (value === "action:llms") {
      window.open("/llms.txt", "_blank", "noopener")
      return
    }
    navigate(value)
  }

  return (
    <Dialog open={open()} onOpenChange={setOpen}>
      <DialogContent class="site-search" showClose={false} data-agent-hidden>
        <DialogTitle class="sr-only">Search Sodium</DialogTitle>
        <Command
          items={data()}
          onAction={run}
          onQueryChange={toTop}
          onValueChange={(value) => {
            if (!value) return
            const match = value.match(/^\/(?:components|blocks)\/([\w-]+)$/)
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
            <CommandInput aria-label="Search pages, components and blocks" placeholder="Search Sodium…" />
            <kbd class="site-search-esc">esc</kbd>
          </div>
          <CommandEmpty class="site-search-empty">Nothing matches your search.</CommandEmpty>
          <CommandList class="site-search-list" ref={list}>
            {(state) => <SearchItems items={state.items} />}
          </CommandList>
          <footer class="site-search-foot" aria-hidden="true">
            <span>
              <kbd>↑</kbd>
              <kbd>↓</kbd> Navigate
            </span>
            <span>
              <kbd>↵</kbd> Open
            </span>
            <span>
              <kbd>/</kbd> Quick search
            </span>
          </footer>
        </Command>
      </DialogContent>
    </Dialog>
  )
}

function SearchItems(props: { items: CommandData }) {
  return (
    <For each={props.items}>
      {(entry) => {
        if (typeof entry === "string") return null
        if ("type" in entry) {
          if (entry.type !== "group") return null
          return (
            <CommandGroup>
              <CommandGroupLabel>{entry.label}</CommandGroupLabel>
              <SearchItems items={entry.items} />
            </CommandGroup>
          )
        }
        const meta = META.get(entry.value)
        return (
          <CommandItem value={entry.value} label={entry.label} keywords={entry.keywords} class="site-search-item">
            <CommandItemText class="site-search-title">{entry.label}</CommandItemText>
            <span class="site-search-detail">{meta?.detail ?? "Action"}</span>
          </CommandItem>
        )
      }}
    </For>
  )
}

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)

/** The single global search trigger, living only in the top bar. */
function SearchTrigger(props: { class?: string; compact?: boolean }) {
  return (
    <button
      type="button"
      class={["search-trigger", props.class, { compact: props.compact }]}
      onClick={openSearch}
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

export { openSearch, SearchPalette, SearchTrigger }
