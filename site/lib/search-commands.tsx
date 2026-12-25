import library from "virtual:sodium-library"
import { createMemo, createSignal, For, onSettled, Show } from "solid-js"
import { aliasesFor } from "@registry/keywords"
import { variantsFor } from "@registry/variants"
import { recipeHref, recipes } from "@registry/recipes"
import { workHref, works } from "../playground/works"
import { installPrompt, uiItems } from "./catalog.ts"
import { FRAMEWORK_INFO } from "./catalog.ts"
import {
  COMPONENT_FAMILIES,
  familyItems,
  familyOf,
  itemHref,
  BLOCK_GROUPS,
  blockItems,
  MOTIONS,
  PRIMITIVE_GROUPS,
  TEMPLATES,
} from "./discovery"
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
import { navigate, path } from "../router"
import { GUIDE_META } from "./guide-list"
import { prefetchComponent } from "./prefetch"
import { framework, setFramework } from "./framework"
import { readTheme, theme, toggleSiteTheme } from "./theme"
import { tokenSystem } from "./token-system"
import { pageCommands } from "./commands"
import { modLabel } from "./keys"
import { notifyCopy, notifyUndoable } from "./notify"
import { recent } from "./recent"

type Entry = { href: string; title: string; detail: string; kind: string; keywords: string[] }

const GUIDES: Entry[] = [
  ...GUIDE_META.map(({ href, title, detail, group, keywords }) => ({
    href,
    title,
    detail,
    kind: "Guide",
    keywords: ["docs", group, ...keywords],
  })),
  {
    href: "/motion",
    title: "All motion and sound",
    detail: "Short interface motions with matching sounds",
    kind: "Catalog",
    keywords: ["motion", "sound", "audio", "sfx", "animation", "feedback", "easing"],
  },
  {
    href: "/primitives",
    title: "All primitives",
    detail: "Unstyled controls, interaction and layout",
    kind: "Catalog",
    keywords: ["primitives", "headless", "hooks", "utilities", "lib", "behavior"],
  },
  {
    href: "/components",
    title: "All components",
    detail: "Styled controls, displays and motion effects",
    kind: "Catalog",
    keywords: ["catalog", "gallery", "index", "motion", "effects"],
  },
  {
    href: "/blocks",
    title: "All blocks",
    detail: "Ready-to-use UI sections",
    kind: "Catalog",
    keywords: ["sections", "showcase", "workflow"],
  },
  {
    href: "/templates",
    title: "All templates",
    detail: "Complete pages composed from blocks",
    kind: "Catalog",
    keywords: ["templates", "pages", "portfolio", "layout", "site"],
  },
  {
    href: "/recipes",
    title: "All recipes",
    detail: "Step-by-step examples for React and Solid",
    kind: "Catalog",
    keywords: ["recipes", "examples", "guide", "how to", "tutorial", "patterns"],
  },
]

const RECIPE_ENTRIES: Entry[] = recipes.map((recipe) => ({
  href: recipeHref(recipe),
  title: recipe.title,
  detail: recipe.group + " recipe",
  kind: "Recipe",
  keywords: ["recipe", "example", recipe.group, ...recipe.parts, ...recipe.keywords],
}))

const FRAME_ENTRIES: Entry[] = library.items
  .filter((item) => item.group === "Frames")
  .map((item) => ({
    title: item.title,
    href: item.href,
    detail:
      item.duration && item.type !== "Music rule"
        ? item.type + " · " + Number(item.duration.toFixed(2)) + "s"
        : item.type,
    kind: "Frame",
    keywords: [...item.keywords, item.description],
  }))

const RESOURCES: Entry[] = [
  {
    href: "/library",
    title: "Library",
    detail: "All UI and motion pieces",
    kind: "Catalog",
    keywords: ["all", "library", "UI", "motion", "frames"],
  },
  {
    href: "/fix",
    title: "Fix clunky UI",
    detail: "Feel six motion faults and fix them in your project",
    kind: "Guide",
    keywords: ["fix", "clunky", "janky", "slow", "motion", "animation", "before", "after", "review-motion", "agent"],
  },
  {
    href: "/frames/make",
    title: "Make a launch video",
    detail: "Type a name, add a screenshot, download a video",
    kind: "Tool",
    keywords: ["frames", "launch", "video", "mp4", "screenshot", "maker"],
  },
  {
    href: "/frames/films",
    title: "Direct a film",
    detail: "Inspect and edit campaigns",
    kind: "Guide",
    keywords: ["frames", "film", "agent", "direct"],
  },
  {
    href: "/frames/styles",
    title: "Frame styles",
    detail: "Art direction and examples",
    kind: "Catalog",
    keywords: ["style", "art direction", "frames"],
  },
  {
    href: "/frames/",
    title: "Sodium Frames",
    detail: "Editable motion and sound for product videos",
    kind: "Catalog",
    keywords: ["frames", "motion", "video", "animation", "film", "transitions", "music", "cli"],
  },
  {
    href: "/frames/guide",
    title: "Frames quick start",
    detail: "Make a product video with the Sodium CLI",
    kind: "Guide",
    keywords: ["sodium frames", "cli", "video", "recording", "init", "render", "mp4"],
  },
  {
    href: "/playground",
    title: "Playground",
    detail: "Interactive scenes with prompts and source",
    kind: "Catalog",
    keywords: ["playground", "interactive", "examples", "motion", "remix"],
  },
  ...works.map((work) => ({
    href: workHref(work),
    title: work.title,
    detail: "Playground",
    kind: "Playground",
    keywords: ["playground", work.slug, work.component, work.summary],
  })),
  {
    href: "/solid",
    title: "Solid 2 setup",
    detail: "Add Sodium to a Solid 2 app",
    kind: "Guide",
    keywords: ["solid", "solidjs", "install", "setup", "shadcn", "vite", "ssr", "start"],
  },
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
    kind: "Component",
    keywords: [
      c.name,
      c.category,
      category,
      category.replace("&", "and"),
      "component",
      ...(c.features ?? []),
      ...aliasesFor(c.name),
    ],
  })),
}))

const BLOCK_ENTRIES = BLOCK_GROUPS.map((group) => ({
  group,
  entries: blockItems(group).map<Entry>((c) => ({
    href: hrefOf(c),
    title: c.title,
    detail: c.description,
    kind: "Block",
    keywords: [
      c.name,
      "block",
      group,
      group.replace("&", "and"),
      c.category,
      ...(c.features ?? []),
      ...aliasesFor(c.name),
    ],
  })),
}))

const MOTION_ENTRIES = MOTIONS.map<Entry>((item) => ({
  href: hrefOf(item),
  title: item.title,
  detail: item.description,
  kind: "Motion",
  keywords: [item.name, "motion", "sound", ...aliasesFor(item.name)],
}))

const PRIMITIVE_ENTRIES = PRIMITIVE_GROUPS.flatMap((group) =>
  group.items.map<Entry>((item) => ({
    href: hrefOf(item),
    title: item.title,
    detail: item.description,
    kind: "Primitive",
    keywords: [item.name, "primitive", "headless", group.title, ...aliasesFor(item.name)],
  })),
)

const TEMPLATE_ENTRIES: Entry[] = TEMPLATES.map((c) => ({
  href: hrefOf(c),
  title: c.title,
  detail: c.description,
  kind: "Template",
  keywords: [
    c.name,
    "template",
    "page",
    familyOf(c),
    familyOf(c).replace("&", "and"),
    ...(c.features ?? []),
    ...aliasesFor(c.name),
  ],
}))

const VARIANT_ENTRIES = uiItems.flatMap((item) =>
  variantsFor(item.name).map<Entry>((variant) => ({
    href: itemHref(item) + "#variant-" + variant.name,
    title: item.title + " · " + variant.title,
    detail: "Variant",
    kind: "Variant",
    keywords: [item.name, variant.name, "variant", ...aliasesFor(item.name)],
  })),
)

const toItem = (entry: Entry): CommandDataItem => ({ value: entry.href, label: entry.title, keywords: entry.keywords })

const STATIC_ENTRIES = [
  ...GUIDES,
  ...RESOURCES,
  ...RECIPE_ENTRIES,
  ...COMPONENT_GROUPS.flatMap((g) => g.entries),
  ...BLOCK_ENTRIES.flatMap((g) => g.entries),
  ...MOTION_ENTRIES,
  ...PRIMITIVE_ENTRIES,
  ...TEMPLATE_ENTRIES,
  ...VARIANT_ENTRIES,
  ...FRAME_ENTRIES,
  ...library.films,
]
const META = new Map(STATIC_ENTRIES.map((e) => [e.href, e]))
const ITEM_HREF = /^\/(?:components|blocks|templates|primitives)\/([\w-]+)$/

type Meta = { detail: string; key?: string }

const promptFor = (name: string) => installPrompt(name, location.origin, framework(), tokenSystem())

const setupPrompt = () => {
  const fw = framework()
  return `Read ${location.origin}/llms.txt. This project uses ${fw === "react" ? "React 19" : "Solid 2"}. Set up Sodium (theme first), then add the components you need from its ${fw} registry, following the rules in that file.`
}

export default function SearchCommands(props: { query: string; onSearch: (next: string) => void; close: () => void }) {
  let input: HTMLInputElement | undefined
  onSettled(() => {
    if (input && input.isConnected) {
      input.focus({ preventScroll: true })
      input.setSelectionRange(input.value.length, input.value.length)
    }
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
      {
        type: "group" as const,
        label: "Resources",
        items: RESOURCES.filter((entry) => entry.href.split("#")[0] !== here()).map(toItem),
      },
      { type: "group" as const, label: "Recipes", items: RECIPE_ENTRIES.map(toItem) },
      { type: "group" as const, label: "Actions", items: strip(quickActions()) },
      { type: "group" as const, label: "Motion and sound", items: MOTION_ENTRIES.map(toItem) },
      { type: "group" as const, label: "Primitives", items: PRIMITIVE_ENTRIES.map(toItem) },
      ...COMPONENT_GROUPS.map((g) => ({ type: "group" as const, label: g.category, items: g.entries.map(toItem) })),
      ...BLOCK_ENTRIES.map((g) => ({ type: "group" as const, label: g.group, items: g.entries.map(toItem) })),
      { type: "group" as const, label: "Templates", items: TEMPLATE_ENTRIES.map(toItem) },
      { type: "group" as const, label: "Variants", items: VARIANT_ENTRIES.map(toItem) },
      { type: "group" as const, label: "Frames", items: FRAME_ENTRIES.map(toItem) },
      { type: "group" as const, label: "Films", items: library.films.map(toItem) },
    ].filter((group) => group.items.length),
  )

  const suggestions = createMemo<CommandData>(() => {
    const current = here()
    const recentItems = recent()
      .filter((href) => href !== current && META.has(href))
      .slice(0, 4)
      .map((href) => toItem(META.get(href)!))
    const goTo = [...RESOURCES.slice(0, 1), ...GUIDES]
      .filter((g) => g.href !== current && !recent().includes(g.href))
      .slice(0, recentItems.length ? 3 : 5)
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
    props.close()
    const item = value.match(ITEM_HREF)
    const mod = event instanceof KeyboardEvent || event instanceof MouseEvent ? event.metaKey || event.ctrlKey : false
    if (mod && META.get(value)?.kind === "Frame") {
      notifyCopy("npx sodium-mcp add frame:" + value.slice("/frames/".length), "Copied the command that adds it")
      return
    }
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
    const firstSuggestion = () => {
      const group = suggestions()[0]
      const item = group && typeof group === "object" && "items" in group ? group.items?.[0] : undefined
      return item && typeof item === "object" && "value" in item ? String(item.value) : null
    }
    const value = highlighted() ?? (props.query.trim() ? null : firstSuggestion())
    if (!value) return null
    if (META.get(value)?.kind === "Frame") return "frame"
    if (ITEM_HREF.test(value)) return "item"
    if (value.startsWith("action:") || value.startsWith("page:")) return "action"
    return "page"
  }

  return (
    <Command
      items={data()}
      emptyItems={suggestions()}
      query={props.query}
      onAction={(value, details) => run(value, details?.event)}
      onQueryChange={(next) => {
        props.onSearch(next)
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
          ref={input}
          aria-label="Search pages, primitives, components, blocks, templates, frames and actions"
          placeholder="Search UI, Frames and commands…"
        />
        <kbd class="site-search-esc">esc</kbd>
      </div>
      <CommandEmpty class="site-search-empty">
        <Show when={props.query.trim()}>
          <p>
            No results for “<strong>{props.query.trim()}</strong>”
          </p>
          <p class="site-search-hint">Try a component like “dialog”, a family like “Choices & ranges”, or “theme”.</p>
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
        <Show when={highlightKind() === "frame"}>
          <span>
            <kbd>{modLabel.trim()}↵</kbd> Copy CLI command
          </span>
        </Show>
        <Show when={highlightKind() === "item"}>
          <span>
            <kbd>{modLabel.trim()}↵</kbd> Copy install prompt
          </span>
        </Show>
      </footer>
    </Command>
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
