import { createEffect, createMemo, createSignal, Errored, For, lazy, Loading, onSettled, Show } from "solid-js"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandInput, CommandItem, CommandItemText, CommandList } from "@/components/ui/command"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { flip } from "@/lib/sodium-flip"
import { moveItem } from "@/lib/sodium-reorder-list"
import { aliasesFor } from "@registry/keywords"
import { variantsFor } from "@registry/variants"
import { FRAMEWORK_INFO, itemHref, previewHref, registry, TOKEN_SYSTEM_INFO } from "../lib/catalog"
import { usePageCommands } from "../lib/commands"
import { CopyButton, SparkIcon } from "../lib/copy"
import { previewDemos } from "../lib/examples"
import { fitPreview } from "../lib/fit-preview"
import { framework, FrameworkSwitch } from "../lib/framework"
import { ArrowIcon, ClearIcon, CodeIcon, ResetIcon, SearchIcon, ToolIcon } from "../lib/icons"
import { useSegmentedIndicator } from "../lib/motion"
import { notifyCopy, notifyUndoable } from "../lib/notify"
import { SaveExample } from "../lib/saved-examples"
import {
  readStarter,
  starterExample,
  starterLink,
  starterPresets,
  starterPrompt,
  type Starter,
  type StarterPreset,
} from "../lib/starter"
import { defaultPage, type PageLayout } from "../lib/starter-layout"
import { PageSettings, PageStage } from "./starter-page"
import { StarterDownload } from "../lib/starter-download"
import { theme } from "../lib/theme"
import { Mode, previewPalette, ThemeKnobs } from "../lib/theme-controls"
import {
  defaultTheme,
  sameTheme,
  themeCss,
  themePresets,
  themeVars,
  withAppearance,
  type ThemeSettings,
} from "../lib/theme-settings"
import { tokenSystem, TokenSystemSwitch } from "../lib/token-system"
import { ShowcaseHead } from "./showcase-head"
import "./showcase.css"
import "./starter.css"

const StarterFiles = lazy(() => import("./starter-files"))
const StarterProjects = lazy(() => import("./starter-projects"))

const options = registry
  .flatMap((item) => {
    if (item.type !== "registry:ui") return []
    const detail = item.layer === "template" ? "Template" : (item.block?.group ?? item.category)
    const keywords = [
      item.name,
      item.layer ?? "",
      detail,
      item.description,
      ...aliasesFor(item.name),
      ...(item.block?.features ?? []),
    ]
    return [
      { value: item.name, label: item.title, keywords, detail },
      ...variantsFor(item.name).map((variant) => ({
        value: item.name + "/" + variant.name,
        label: item.title + " · " + variant.title,
        keywords: [...keywords, variant.name, "variant"],
        detail: "Variant",
      })),
    ]
  })
  .sort((a, b) => a.label.localeCompare(b.label))

const details = new Map(options.map((option) => [option.value, option.detail]))

function ExamplePicker(props: {
  open: boolean
  onChange: (open: boolean) => void
  items: string[]
  onAdd: (id: string) => void
}) {
  const available = createMemo(() => {
    const selected = new Set(props.items)
    return options.filter((option) => !selected.has(option.value))
  })
  return (
    <Dialog open={props.open} onOpenChange={props.onChange}>
      <DialogContent class="site-search" showClose={false} data-agent-hidden>
        <DialogTitle class="sr-only">Add an example</DialogTitle>
        <Command items={available()} onAction={props.onAdd}>
          <div class="site-search-field">
            <SearchIcon />
            <CommandInput aria-label="Find an example" placeholder="Find an example…" />
            <kbd class="site-search-esc">esc</kbd>
          </div>
          <CommandEmpty class="site-search-empty">
            {available().length ? "No other examples match your search." : "All examples are already in this project."}
          </CommandEmpty>
          <CommandList class="site-search-list">
            {(state) => (
              <For each={state.items}>
                {(entry) => {
                  if (typeof entry === "string" || "type" in entry) return null
                  return (
                    <CommandItem
                      value={entry.value}
                      label={entry.label}
                      keywords={entry.keywords}
                      class="site-search-item"
                    >
                      <CommandItemText class="site-search-title">{entry.label}</CommandItemText>
                      <span class="site-search-detail">{details.get(entry.value)}</span>
                    </CommandItem>
                  )
                }}
              </For>
            )}
          </CommandList>
          <footer class="site-search-foot" aria-hidden="true">
            <span>
              <kbd>↑</kbd>
              <kbd>↓</kbd> Move
            </span>
            <span>
              <kbd>↵</kbd> Add to project
            </span>
          </footer>
        </Command>
      </DialogContent>
    </Dialog>
  )
}

function StarterTheme(props: {
  settings: ThemeSettings
  onChange: (settings: ThemeSettings, persist?: boolean) => void
  dark: boolean
  onPreview: (dark: boolean) => void
}) {
  return (
    <div class="starter-theme">
      <div class="starter-styles" role="group" aria-label="Theme presets">
        <For each={themePresets}>
          {(preset) => (
            <button
              type="button"
              aria-pressed={sameTheme(props.settings, preset.settings) ? "true" : "false"}
              onClick={() => props.onChange(preset.settings)}
            >
              {preset.name}
            </button>
          )}
        </For>
      </div>
      <ThemeKnobs
        settings={props.settings}
        onChange={(settings) => props.onChange(settings, false)}
        onCommit={props.onChange}
        onPreview={props.onPreview}
      />
      <div class="starter-theme-tools">
        <Mode dark={props.dark} change={props.onPreview} />
        <CopyButton label="Copy CSS" text={() => themeCss(props.settings)} />
      </div>
    </div>
  )
}

function stage(id: string, appearance: () => ThemeSettings | undefined, dark: () => boolean) {
  const { item, variant, title } = starterExample(id)!
  const Example = previewDemos[id]
  const [reset, setReset] = createSignal(0)
  const reflow = item.block && item.category !== "Motion"
  let frame: HTMLDivElement | undefined
  let content: HTMLDivElement | undefined
  onSettled(() => {
    if (!reflow && frame && content) return fitPreview(frame, content, { layoutWidth: item.block ? 1024 : 544 })
  })
  return (
    <section class="starter-preview" aria-label={title + " preview"}>
      <header class="starter-preview-head" data-agent-hidden>
        <span>{title}</span>
        <button
          class="starter-tool"
          type="button"
          title="Reset"
          aria-label={"Reset " + title}
          onClick={() => setReset((value) => value + 1)}
        >
          <ResetIcon />
        </button>
        <a
          class="starter-tool"
          aria-label="Preview"
          title="Preview"
          href={withAppearance(previewHref(id, dark() ? "dark" : "light"), appearance())}
          target="_blank"
          rel="noopener"
        >
          <ArrowIcon />
        </a>
        <a
          class="starter-tool"
          aria-label="Docs"
          title="Docs"
          href={itemHref(item) + (variant ? "#variant-" + variant : "")}
        >
          <ToolIcon name="book" />
        </a>
      </header>
      <div
        class="starter-canvas"
        data-sodium-block
        data-template={item.layer === "template" ? "" : undefined}
        style={{
          ...previewPalette(dark()),
          ...themeVars(appearance() ?? defaultTheme),
          "color-scheme": dark() ? "dark" : "light",
        }}
      >
        <div class={["starter-frame", { "fit-preview-frame": !reflow }]} ref={frame}>
          <div class={reflow ? "starter-fluid" : "fit-preview-content"} ref={content}>
            <For each={[reset()]}>
              {() => (
                <Errored
                  fallback={(_error, retry) => (
                    <Button variant="outline" data-agent-hidden onClick={() => retry()}>
                      Retry preview
                    </Button>
                  )}
                >
                  <Loading
                    fallback={
                      <span class="preview-loading" data-preview-loading data-agent-hidden>
                        Loading preview…
                      </span>
                    }
                  >
                    <Example headingLevel={2} />
                  </Loading>
                </Errored>
              )}
            </For>
          </div>
        </div>
      </div>
    </section>
  )
}

function read() {
  return readStarter(location.search, { framework: framework(), tokens: tokenSystem() })
}

export function StarterPage() {
  const [starter, setStarter] = createSignal(read)
  const [picker, setPicker] = createSignal(false)
  const [filesOpen, setFilesOpen] = createSignal(false)
  const [projectsOpen, setProjectsOpen] = createSignal(location.hash === "#projects")
  const [editing, setEditing] = createSignal(location.hash === "#theme")
  const [mode, setMode] = createSignal<boolean>()
  let previousPage: PageLayout | undefined
  const dark = () => mode() ?? theme() === "dark"
  const selected = createMemo(() => starter().show)
  const position = createMemo(() => starter().items.indexOf(selected()))
  const activeName = createMemo(() => starterExample(selected())?.title)
  const appearance = () => starter().appearance
  const changeTheme = (settings: ThemeSettings, persist = true) =>
    update({ appearance: sameTheme(settings, defaultTheme) ? undefined : settings }, persist)
  let format: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => format,
    () => indicator,
    () => (starter().sourceOnly ? "source" : "vite"),
  )
  let list: HTMLDivElement | undefined
  let addButton: HTMLButtonElement | undefined
  createEffect(
    () => [selected(), position(), editing()] as const,
    () => {
      const row = list?.querySelector<HTMLElement>("[data-current]")
      if (!list || !row) return
      const bottom = row.offsetTop + row.offsetHeight
      if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight
    },
  )
  const projectLink = () => location.origin + starterLink(starter())
  const presetName = createMemo(
    () => starterPresets.find((preset) => preset.items.join(",") === starter().items.join(","))?.name,
  )
  const update = (changes: Partial<Starter>, persist = true) => {
    const next = { ...starter(), ...changes }
    if (changes.items) next.unavailable = 0
    setStarter(next)
    if (persist && location.pathname.replace(/\/$/, "") === "/starter")
      history.replaceState(history.state, "", starterLink(next))
  }
  const viewProjects = (open: boolean) => {
    setProjectsOpen(open)
    if (!open && location.hash === "#projects")
      history.replaceState(history.state, "", location.pathname + location.search)
  }
  const openProject = (next: Starter, name: string) => {
    const previous = starter()
    const page = previousPage
    const wasEditing = editing()
    const previousMode = mode()
    viewProjects(false)
    if (starterLink(next) === starterLink(previous)) return
    const restore = (value: Starter) => {
      previousPage = undefined
      setMode(undefined)
      setEditing(false)
      setStarter(value)
      if (location.pathname.replace(/\/$/, "") === "/starter")
        history.replaceState(history.state, "", starterLink(value))
    }
    restore(next)
    notifyUndoable("Opened “" + name + "”", () => {
      restore(previous)
      previousPage = page
      setEditing(wasEditing)
      setMode(previousMode)
    })
  }
  const setPage = (enabled: boolean) => {
    if (!!starter().page === enabled) return
    if (!enabled) previousPage = starter().page
    update({ page: enabled ? (previousPage ?? defaultPage) : undefined })
  }
  const choose = ({ items, page }: StarterPreset) => {
    const previous = starter()
    if (items.join(",") === previous.items.join(",") && (!page || previous.page)) return
    if ((!presetName() || previous.page) && previous.items.length) {
      notifyUndoable("Replaced your selection", () =>
        update({ items: previous.items, show: previous.show, page: previous.page }),
      )
    }
    previousPage = undefined
    update({ items, show: items[0], page: page ?? (previous.page && defaultPage) })
    setEditing(false)
  }
  const add = (id: string) => {
    setPicker(false)
    if (starter().items.includes(id)) return
    setEditing(false)
    update({ items: [...starter().items, id], show: id })
  }
  const remove = (id: string) => {
    const previous = starter()
    const index = previous.items.indexOf(id)
    const rows = list?.querySelectorAll<HTMLButtonElement>(".starter-select")
    const focus = rows?.[index + 1] ?? rows?.[index - 1] ?? addButton
    focus?.focus({ preventScroll: true })
    const items = previous.items.filter((value) => value !== id)
    update({ items, show: id === previous.show ? (items[index] ?? items.at(-1) ?? "") : previous.show })
    notifyUndoable("Removed " + starterExample(id)!.title, () => {
      const current = starter().items
      if (!current.includes(id)) update({ items: current.toSpliced(index, 0, id), show: id })
    })
  }
  const move = (id: string, direction: -1 | 1) => {
    if (!list) return
    const entries = starter().items.map((id) => ({ id, label: starterExample(id)!.title }))
    const moved = moveItem(entries, id, direction)
    if (moved === entries) return
    const rows = Array.from(list.querySelectorAll<HTMLElement>(".starter-row"), (el, i) => ({ el, key: entries[i].id }))
    flip(rows, () => {
      update({ items: moved.map((entry) => entry.id), show: id })
      return true
    })
  }
  onSettled(() => {
    const sync = () => {
      if (location.pathname.replace(/\/$/, "") !== "/starter") return
      setStarter(read)
      previousPage = undefined
      setEditing(location.hash === "#theme")
      setProjectsOpen(location.hash === "#projects")
    }
    const showPanel = () => {
      if (location.hash === "#theme") setEditing(true)
      setProjectsOpen(location.hash === "#projects")
    }
    window.addEventListener("hashchange", showPanel)
    window.addEventListener("collectionnavigation", sync)
    window.addEventListener("popstate", sync)
    return () => {
      window.removeEventListener("hashchange", showPanel)
      window.removeEventListener("collectionnavigation", sync)
      window.removeEventListener("popstate", sync)
    }
  })
  usePageCommands(() => [
    ...(starter().items.length
      ? [
          {
            id: "view-project-files",
            label: "View project files",
            detail: "Search and copy the files in this starter",
            keywords: ["source", "inspect", "code", "zip", "download", "project"],
            run: () => setFilesOpen(true),
          },
        ]
      : []),
    {
      id: "starter-projects",
      label: "Saved projects",
      detail: "Save, open and import project layouts",
      key: "p",
      keywords: ["starter", "save project", "projects", "json", "import", "export", "restore"],
      run: () => viewProjects(true),
    },
    {
      id: "add-example",
      label: "Add an example",
      detail: "Choose another demo for this starter",
      key: "/",
      keywords: ["search", "add", "project"],
      run: () => setPicker(true),
    },
    {
      id: "project-layout",
      label: starter().page ? "Switch to example gallery" : "Compose a single page",
      detail: starter().page ? "Open one example at a time" : "Lay out examples together in a responsive grid",
      keywords: ["build", "page", "compose", "layout", "gallery", "columns", "sections"],
      run: () => setPage(!starter().page),
    },
    {
      id: "edit-theme",
      label: editing() ? "Show selected examples" : "Edit project theme",
      detail: "Adjust spacing, corners and light and dark primary colors",
      keywords: ["appearance", "theme", "styles", "css", "radius", "height"],
      run: () => setEditing((value) => !value),
    },
    {
      id: "share-starter",
      label: "Copy project link",
      detail: "Share the selected examples and project settings",
      keywords: ["starter", "copy", "url", "share"],
      run: () => notifyCopy(projectLink(), "Copied project link"),
    },
  ])
  return (
    <div class="showcase starter">
      <ShowcaseHead title="Project starter" count={starter().items.length} />
      <Show when={starter().unavailable}>
        <p role="status" class="starter-next" data-agent-hidden>
          Some examples in this link are unavailable. Only the examples listed below will be included.
        </p>
      </Show>
      <div class="starter-toolbar" data-agent-hidden>
        <div class="starter-presets" role="group" aria-label="Starter presets">
          <For each={starterPresets}>
            {(preset) => (
              <button
                type="button"
                aria-pressed={presetName() === preset.name ? "true" : "false"}
                onClick={() => choose(preset)}
              >
                {preset.name}
              </button>
            )}
          </For>
        </div>
        <div class="starter-modes">
          <Button variant="outline" aria-haspopup="dialog" aria-keyshortcuts="p" onClick={() => viewProjects(true)}>
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M1.5 4A1.5 1.5 0 0 1 3 2.5h3l2 2h5A1.5 1.5 0 0 1 14.5 6v6a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 12Z" />
            </svg>
            Projects
          </Button>
          <div class="starter-layout-switch" role="group" aria-label="Project layout">
            <button type="button" aria-pressed={!starter().page ? "true" : "false"} onClick={() => setPage(false)}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <rect x="1.5" y="2.5" width="13" height="11" rx="2" />
                <path d="M5.5 3v10" />
              </svg>
              Gallery
            </button>
            <button type="button" aria-pressed={starter().page ? "true" : "false"} onClick={() => setPage(true)}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <rect x="1.5" y="1.5" width="13" height="13" rx="2" />
                <path d="M2 6.5h12M8 7v7" />
              </svg>
              Page
            </button>
          </div>
        </div>
      </div>
      <div class="starter-workspace">
        <section
          class="starter-list"
          data-editing={editing() ? "" : undefined}
          data-agent-hidden
          aria-label="Project settings"
        >
          <div class="starter-list-head">
            <div role="group" aria-label="Project controls">
              <button type="button" aria-pressed={!editing() ? "true" : "false"} onClick={() => setEditing(false)}>
                Examples
              </button>
              <button
                type="button"
                id="theme"
                aria-pressed={editing() ? "true" : "false"}
                onClick={() => setEditing(true)}
                data-custom={appearance() ? "" : undefined}
              >
                Theme
              </button>
            </div>
            <Show
              when={!editing()}
              fallback={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    changeTheme(defaultTheme)
                    setMode(undefined)
                  }}
                  aria-label="Reset theme"
                >
                  <ResetIcon />
                </Button>
              }
            >
              <Button
                ref={addButton}
                variant="ghost"
                size="sm"
                onClick={() => setPicker(true)}
                aria-label="Add example"
                title="Add example"
              >
                <ToolIcon name="add" />
              </Button>
            </Show>
          </div>
          <Show
            when={!editing()}
            fallback={
              <StarterTheme
                settings={appearance() ?? defaultTheme}
                onChange={changeTheme}
                dark={dark()}
                onPreview={setMode}
              />
            }
          >
            <div class="starter-rows" ref={list}>
              <For each={starter().items}>
                {(id) => {
                  const { title } = starterExample(id)!
                  return (
                    <div class="starter-row" data-current={id === starter().show ? "" : undefined}>
                      <button
                        type="button"
                        class="starter-select"
                        aria-description={
                          starter().page ? (starter().page?.widths[id] ?? 12) + " of 12 columns" : details.get(id)
                        }
                        aria-pressed={id === starter().show ? "true" : "false"}
                        aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
                        onKeyDown={(event) => {
                          if (!event.altKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return
                          event.preventDefault()
                          move(id, event.key === "ArrowUp" ? -1 : 1)
                        }}
                        onClick={() => update({ show: id })}
                      >
                        <span>{title}</span>
                        <Show when={starter().page}>
                          <span class="starter-span" aria-hidden="true">
                            <span style={{ transform: `scaleX(${(starter().page?.widths[id] ?? 12) / 12})` }} />
                          </span>
                        </Show>
                      </button>
                      <SaveExample id={id} />
                      <button
                        type="button"
                        class="starter-remove"
                        title="Remove"
                        aria-label={"Remove " + title}
                        onClick={() => remove(id)}
                      >
                        <ClearIcon />
                      </button>
                    </div>
                  )
                }}
              </For>
            </div>
            <Show when={starter().items.length > 1}>
              <div class="starter-order" role="group" aria-label="Reorder examples">
                <span role="status" aria-atomic="true">
                  <span class="sr-only">{activeName() + ", "}</span>
                  {position() + 1} / {starter().items.length}
                </span>
                <For each={[-1, 1] as const}>
                  {(direction) => {
                    const up = direction === -1
                    return (
                      <Button
                        variant="ghost"
                        size="icon"
                        focusableWhenDisabled
                        disabled={position() === (up ? 0 : starter().items.length - 1)}
                        aria-label={"Move " + activeName() + (up ? " up" : " down")}
                        title={up ? "Move up · Alt + ↑" : "Move down · Alt + ↓"}
                        onClick={() => move(selected(), direction)}
                      >
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.5"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          aria-hidden="true"
                        >
                          <path d={up ? "M8 13V3m-4 4 4-4 4 4" : "M8 3v10m-4-4 4 4 4-4"} />
                        </svg>
                      </Button>
                    )
                  }}
                </For>
              </div>
            </Show>
            <Show when={starter().page && activeName()}>
              <PageSettings
                page={starter().page!}
                id={selected()}
                name={activeName()!}
                change={(page) => update({ page })}
              />
            </Show>
          </Show>
        </section>
        <Show
          when={starter().items.length && starter().page}
          fallback={
            <For
              each={selected() ? [selected()] : []}
              fallback={
                <div class="starter-empty" data-agent-hidden>
                  <Button variant="outline" onClick={() => setPicker(true)}>
                    Choose an example
                  </Button>
                </div>
              }
            >
              {(id) => stage(id, appearance, dark)}
            </For>
          }
        >
          <PageStage
            items={starter().items}
            page={starter().page!}
            selected={selected()}
            onSelect={(show) => update({ show })}
            dark={dark()}
            appearance={appearance()}
          />
        </Show>
      </div>
      <section class="starter-export" aria-label="Download project" data-agent-hidden>
        <div class="starter-settings">
          <FrameworkSwitch value={starter().framework} onChange={(framework) => update({ framework })} />
          <TokenSystemSwitch value={starter().tokens} onChange={(tokens) => update({ tokens })} />
          <div ref={format} class="segmented starter-format" role="group" aria-label="Download format">
            <span class="nav-indicator segmented-indicator" ref={indicator} aria-hidden="true" />
            <button
              type="button"
              aria-pressed={starter().sourceOnly ? "false" : "true"}
              onClick={() => update({ sourceOnly: false })}
            >
              Vite app
            </button>
            <button
              type="button"
              aria-pressed={starter().sourceOnly ? "true" : "false"}
              onClick={() => update({ sourceOnly: true })}
            >
              Source only
            </button>
          </div>
        </div>
        <div class="starter-actions">
          <CopyButton ariaLabel="Copy link" text={projectLink} disabled={!starter().items.length} size="icon" />
          <Button
            variant="outline"
            size="icon"
            aria-label="View files"
            title="View files"
            disabled={!starter().items.length}
            onClick={() => setFilesOpen(true)}
          >
            <CodeIcon />
          </Button>
          <StarterDownload starter={starter()} />
        </div>
      </section>
      <details class="starter-setup" data-agent-hidden>
        <summary>Setup</summary>
        <Show
          when={starter().sourceOnly}
          fallback={
            <p class="starter-next">
              Unzip the project, then run <code>npm install</code> and <code>npm run dev</code> with Node.js 26. Edit{" "}
              <Show
                when={starter().page}
                fallback={
                  <>
                    the demos in <code>src/examples/</code>
                  </>
                }
              >
                the layout in <code>src/sodium-page.tsx</code>
              </Show>{" "}
              and <a href={withAppearance("/docs/theming", appearance())}>theme settings</a> in <code>src/app.css</code>
              . Run <code>npm run build:html</code> for a single offline file. Use <code>npm run dev:agent</code> for
              local <a href="/docs/mcp">Sodium MCP</a> access.
            </p>
          }
        >
          <div class="starter-integrate" data-agent-hidden>
            <p class="starter-next">
              Add the examples, shared dependencies and theme to an existing {FRAMEWORK_INFO[starter().framework].label}{" "}
              app. Follow <code>SODIUM.md</code> in the ZIP or copy the setup prompt for your coding agent.
            </p>
            <CopyButton
              label="Copy install prompt"
              icon={<SparkIcon />}
              text={() => starterPrompt(starter(), location.origin)}
              disabled={!starter().items.length}
              variant="outline"
            />
          </div>
        </Show>
      </details>
      <ExamplePicker open={picker()} onChange={setPicker} items={starter().items} onAdd={add} />
      <Dialog open={projectsOpen()} onOpenChange={viewProjects}>
        <DialogContent class="starter-projects" data-agent-hidden>
          <DialogTitle>Projects</DialogTitle>
          <Show when={projectsOpen()}>
            <Errored
              fallback={(_error, retry) => (
                <div role="alert">
                  Couldn’t load projects.{" "}
                  <Button variant="outline" onClick={() => retry()}>
                    Retry
                  </Button>
                </div>
              )}
            >
              <Loading fallback={<p role="status">Loading projects…</p>}>
                <StarterProjects starter={starter()} onOpen={openProject} />
              </Loading>
            </Errored>
          </Show>
        </DialogContent>
      </Dialog>
      <Dialog open={filesOpen()} onOpenChange={setFilesOpen}>
        <DialogContent class="starter-files" data-agent-hidden>
          <header>
            <DialogTitle>Project files</DialogTitle>
            <span>
              {FRAMEWORK_INFO[starter().framework].label} · {TOKEN_SYSTEM_INFO[starter().tokens].label}
            </span>
          </header>
          <Show when={filesOpen()}>
            <Errored
              fallback={(_error, retry) => (
                <div class="starter-files-status" role="alert">
                  Couldn’t load the file browser.
                  <Button variant="outline" onClick={() => retry()}>
                    Retry
                  </Button>
                </div>
              )}
            >
              <Loading
                fallback={
                  <div class="starter-files-status" role="status">
                    Loading files…
                  </div>
                }
              >
                <StarterFiles starter={starter()} />
              </Loading>
            </Errored>
          </Show>
        </DialogContent>
      </Dialog>
    </div>
  )
}
