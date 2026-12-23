import { createEffect, createMemo, createSignal, Errored, For, Loading, onSettled, Show } from "solid-js"
import { createStore } from "solid-js"
import { Dynamic, type JSX } from "@solidjs/web"
import { installPrompt, previewHref, usageFor } from "../lib/catalog.ts"
import {
  FRAMEWORK_INFO,
  getItem,
  installItems,
  partsOf,
  usedBy,
  type Control,
  type RegistryItem,
} from "../lib/catalog.ts"
import { variantsFor, type Variant } from "@registry/variants"
import { recipeHref, recipesFor } from "@registry/recipes"
import { workHref, works } from "../playground/works"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/solid/collapsible"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { agent } from "../agent"
import { navigate } from "../router"
import { usePageCommands } from "../lib/commands"
import { sourceHref } from "../lib/repository"
import { inviteStar, notifyCopy } from "../lib/notify"
import { TextBlock } from "../lib/text-block"
import { CodeBlock, LoadFallback, SourceFile } from "../lib/code"
import { CopyButton, SparkIcon } from "../lib/copy"
import { useApi, useSource, type ApiDocs, type FrameworkDocs, type SourceLoader } from "../lib/docs-cache"
import { controlHash, isCustomization, readControls } from "../lib/playground-settings"
import { previewDemos } from "../lib/examples"
import { fitPreview } from "../lib/fit-preview"
import { previewCorners } from "../lib/preview-radius"
import { PreviewLinks } from "../lib/preview-links"
import { theme } from "../lib/theme"
import { framework, FrameworkSwitch } from "../lib/framework"
import { tokenSystem, TokenSystemSwitch } from "../lib/token-system"
import { ItemLinks } from "./item-links"
import { frameFor } from "../lib/library-pairs"
import { FilmSeam, FilmSwitch } from "./film-seam"
import {
  COMPONENT_FAMILIES,
  LAYER_LABELS,
  familyItems,
  familyOf,
  itemHref,
  orderedBlocks,
  TEMPLATES,
} from "../lib/discovery"
import { ArrowIcon, ArrowLeftIcon, ArrowRightIcon, CodeIcon, ResetIcon } from "../lib/icons"
import { useSegmentedIndicator } from "../lib/motion"
import { playgrounds } from "../playgrounds"
import { DesktopPreview } from "../lib/desktop-preview"
import { ExpandIcon, FullPageStage } from "../lib/full-page-stage"
import { TemplateViewport } from "../lib/template-viewport"
import "./showcase.css"
import "./component-docs.css"

const siteUrl = () => location.origin
const orderedComponents = COMPONENT_FAMILIES.flatMap(familyItems)

function SourceFilesTabs(props: { files: FrameworkDocs["files"] }) {
  const [activeIndex, setActiveIndex] = createSignal(0)
  let groupEl: HTMLDivElement | undefined
  let indicatorEl: HTMLSpanElement | undefined

  createEffect(
    () => props.files.length,
    (len) => {
      setActiveIndex((index) => (index < len ? index : 0))
    },
  )

  useSegmentedIndicator(
    () => groupEl,
    () => indicatorEl,
    () => [activeIndex(), props.files.length],
  )

  const current = createMemo(() => props.files[Math.min(activeIndex(), Math.max(0, props.files.length - 1))])

  return (
    <div class="source-tabs">
      <Show when={props.files.length > 1}>
        <div class="source-tabs-bar" ref={groupEl} role="group" aria-label="Source files">
          <span class="nav-indicator source-tabs-indicator" ref={indicatorEl} aria-hidden="true" />
          <For each={props.files}>
            {(file, i) => (
              <button
                type="button"
                aria-pressed={activeIndex() === i() ? "true" : "false"}
                onClick={() => setActiveIndex(i())}
              >
                {file.target.split("/").pop()}
              </button>
            )}
          </For>
        </div>
      </Show>
      <Show when={current()}>{(file) => <SourceFile file={file()} />}</Show>
    </div>
  )
}

function ComponentDocs(props: { item: RegistryItem }) {
  const { data: api, failed, retry } = useApi(() => props.item.name)
  const docs = () => api()?.sources[framework()]
  const variants = createMemo(() => variantsFor(props.item.name))
  const recipes = createMemo(() => recipesFor(props.item.name))
  const scenes = createMemo(() => works.filter((work) => work.component === props.item.name))

  const isTemplate = () => props.item.layer === "template"
  const siblings = createMemo(() =>
    isTemplate() ? TEMPLATES : props.item.layer === "block" ? orderedBlocks : orderedComponents,
  )
  const index = createMemo(() => siblings().findIndex((c) => c.name === props.item.name))
  const prev = createMemo(() => siblings()[index() - 1])
  const next = createMemo(() => siblings()[index() + 1])
  const group = () => familyOf(props.item)
  const hrefOf = itemHref
  const kind = () => props.item.layer
  const collection = () =>
    isTemplate()
      ? { href: "/templates", title: "Templates" }
      : props.item.layer === "block"
        ? { href: "/blocks", title: "Blocks" }
        : { href: "/components", title: "Components" }
  usePageCommands(() => [
    ...(prev()
      ? [
          {
            id: "previous",
            label: `Previous: ${prev()!.title}`,
            detail: `The ${kind()} before this one`,
            key: "[",
            keywords: ["previous", "back", "prev"],
            run: () => navigate(hrefOf(prev()!)),
          },
        ]
      : []),
    ...(next()
      ? [
          {
            id: "next",
            label: `Next: ${next()!.title}`,
            detail: `The ${kind()} after this one`,
            key: "]",
            keywords: ["next", "forward"],
            run: () => navigate(hrefOf(next()!)),
          },
        ]
      : []),
    {
      id: "preview",
      label: `Open ${props.item.title} preview`,
      detail: "The complete example in a new tab",
      keywords: ["preview", "standalone", "embed", "full screen", "share"],
      run: () => window.open(previewHref(props.item.name, theme()), "_blank", "noopener"),
    },
    {
      id: "markdown",
      label: `Open ${props.item.title} as Markdown`,
      detail: `The ${FRAMEWORK_INFO[framework()].label} docs agents read, in a new tab`,
      keywords: ["markdown", "md", "agent", "docs", "llms"],
      run: () => window.open(`/r/${framework()}/${props.item.name}.md`, "_blank", "noopener"),
    },
  ])

  return (
    <article
      data-viewport={props.item.viewport}
      data-layer={props.item.layer ?? undefined}
      class={["doc", "component-doc", { "doc-block": !!props.item.showcase }]}
    >
      <header class="doc-head" data-agent-hidden>
        <div class="component-links">
          <p class="eyebrow">
            <a href={collection().href}>{collection().title}</a>{" "}
            <Show when={props.item.viewport === "desktop"}>
              <span class="desktop-badge">Desktop</span>
            </Show>
            <Show when={!isTemplate()}>
              <span aria-hidden="true">/</span>{" "}
              <a href={`${collection().href}?group=${encodeURIComponent(group())}`}>{group()}</a>
            </Show>
          </p>
          <div class="component-sources">
            <Show when={frameFor.get(props.item.name)}>
              {(id) => (
                <a class="component-source-link" href={"/frames/#/" + id()}>
                  Related Frame <ArrowIcon />
                </a>
              )}
            </Show>
            <a
              class="component-source-link"
              href={sourceHref(props.item.name, framework())}
              target="_blank"
              rel="noopener"
            >
              View source on GitHub <ArrowIcon />
            </a>
          </div>
        </div>
        <h1>{props.item.title}</h1>
        <p class="lede">{props.item.description}</p>
      </header>

      <Show
        when={playgrounds[props.item.name]}
        fallback={
          <div class="playground">
            <CodeInstallPanel item={props.item} api={api()} failed={failed()} retry={retry} />
          </div>
        }
      >
        {(pg) => <PlaygroundView item={props.item} pg={pg()} api={api()} failed={failed()} retry={retry} />}
      </Show>

      <Show when={variants().length}>
        <section id="variants" class="reveal">
          <h2 data-agent-hidden>Variants</h2>
          <div class="variants">
            <For each={variants()}>
              {(variant) => (
                <VariantView
                  layoutWidth={props.item.name === "navbar" ? 48 * 16 : 34 * 16}
                  reflow={!!props.item.showcase}
                  item={props.item}
                  variant={variant}
                  load={docs()?.variants[variant.name]}
                  failed={failed()}
                  retry={retry}
                />
              )}
            </For>
          </div>
        </section>
      </Show>

      <Show when={scenes().length}>
        <section id="playground" data-agent-hidden>
          <h2>Playground</h2>
          <For each={scenes()}>
            {(work) => (
              <a class="component-recipe" href={workHref(work)}>
                <strong>{work.title}</strong>
                <ArrowRightIcon />
                <span>{work.summary}</span>
              </a>
            )}
          </For>
        </section>
      </Show>
      <Show when={recipes().length}>
        <section id="recipes" data-agent-hidden>
          <h2>Recipes</h2>
          <For each={recipes()}>
            {(recipe) => (
              <a class="component-recipe" href={recipeHref(recipe)}>
                <strong>{recipe.title}</strong>
                <ArrowRightIcon />
                <span>{recipe.summary}</span>
              </a>
            )}
          </For>
        </section>
      </Show>
      <Show when={failed() && !api()}>
        <LoadFallback failed retry={retry} />
      </Show>
      <Show when={api()?.props?.length || api()?.attributes?.length || api()?.agent || api()?.keyboard?.length}>
        <section id="api" class="component-api" data-agent-hidden>
          <h2>API</h2>

          <Show when={api()?.props?.length}>
            <section id="props" class="api-part">
              <h3>Props</h3>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Prop</th>
                      <th>Type</th>
                      <th>Default</th>
                      <th>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={api()?.props}>
                      {(p) => (
                        <tr>
                          <td>
                            <code class="prop-name">{p.name}</code>
                            <Show when={p.part}>
                              <div class="muted small">{p.part}</div>
                            </Show>
                          </td>
                          <td>
                            <code class="prop-type">{p.type}</code>
                          </td>
                          <td class="prop-default">
                            {p.default ? <code>{p.default}</code> : <span class="muted">–</span>}
                          </td>
                          <td>{p.description}</td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            </section>
          </Show>

          <Show when={api()?.attributes?.length}>
            <section id="styling" class="api-part">
              <h3>Styling</h3>
              <p class="small muted">
                <code>@layer sodium</code> · <a href="/docs#theming">Theme and customization</a>
              </p>
              <ul class="attr-list">
                <For each={api()?.attributes}>
                  {(a) => (
                    <li>
                      <code>[data-slot="{a.part}"]</code>
                      <span>
                        <For each={a.attrs}>{(attr) => <code class="attr">{attr}</code>}</For>
                      </span>
                    </li>
                  )}
                </For>
              </ul>
            </section>
          </Show>

          <Show when={api()?.agent}>
            {(agentInfo) => (
              <section id="agents" class="api-part">
                <h3>Agent</h3>
                <dl class="agent-api">
                  <dt>Reads</dt>
                  <dd>{agentInfo().reads.join(", ") || "—"}</dd>
                  <dt>Actions</dt>
                  <dd>
                    <Show when={agentInfo().actions.length} fallback="Read-only">
                      <For each={agentInfo().actions}>
                        {(a, i) => (
                          <>
                            {i() > 0 ? ", " : ""}
                            <code>{a}</code>
                          </>
                        )}
                      </For>
                    </Show>
                  </dd>
                </dl>
                <a class="small muted" href="/docs/agents">
                  Agent bridge reference
                </a>
                <Show when={agentInfo().note}>
                  <p class="note">{agentInfo().note}</p>
                </Show>
              </section>
            )}
          </Show>

          <Show when={api()?.keyboard?.length}>
            <section id="keyboard" class="api-part">
              <h3>Keyboard</h3>
              <div class="table-wrap">
                <table class="keys">
                  <tbody>
                    <For each={api()?.keyboard}>
                      {([keys, action]) => (
                        <tr>
                          <td>
                            <kbd>{keys}</kbd>
                          </td>
                          <td>{action}</td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            </section>
          </Show>
        </section>
      </Show>

      <nav class="pager reveal" aria-label={collection().title} data-agent-hidden>
        <Show when={prev()} fallback={<span />}>
          {(p) => (
            <a href={itemHref(p())}>
              <span class="pager-dir">
                <ArrowLeftIcon /> Previous
              </span>
              <strong>{p().title}</strong>
            </a>
          )}
        </Show>
        <Show when={next()}>
          {(n) => (
            <a href={itemHref(n())} class="next">
              <span class="pager-dir">
                Next <ArrowRightIcon />
              </span>
              <strong>{n().title}</strong>
            </a>
          )}
        </Show>
      </nav>
    </article>
  )
}

function PreviewLink(props: { id: string; settings?: string }) {
  return (
    <a
      href={previewHref(props.id, theme()) + (props.settings ?? "")}
      class="stage-pill-btn stage-pill-ghost demo-preview-link"
      target="_blank"
      rel="noopener"
      title={props.settings ? "Open the customized playground in a new tab" : "Open the complete example in a new tab"}
    >
      <span>Open</span> Preview <ArrowIcon />
    </a>
  )
}

function PlaygroundView(props: {
  item: RegistryItem
  pg: (typeof playgrounds)[string]
  api?: ApiDocs
  failed: boolean
  retry: () => void
}) {
  const [values, setValues] = createStore<Record<string, any>>((draft: Record<string, any>) => {
    Object.assign(draft, readControls(props.item.controls, location.hash))
  }, {})
  const [customize, setCustomize] = createSignal(isCustomization(location.hash))
  const [changed, setChanged] = createSignal(false)
  const [film, setFilm] = createSignal(false)
  const settings = createMemo(() => controlHash(props.item.controls, values))
  const canReset = () => changed() || Boolean(settings())
  const share = () => location.origin + itemHref(props.item) + (settings() || "#customize")
  const set = (name: string, value: unknown) => {
    setValues((draft) => {
      draft[name] = value
    })
    setFilm(false)
    setChanged(true)
  }
  const [revision, setRevision] = createSignal(0)
  let demo: HTMLDivElement | undefined
  let fit: HTMLDivElement | undefined
  const hasControls = () => Boolean(props.item.controls?.length)
  const reflow = () => !!props.item.showcase

  onSettled(() => {
    const stage = fit
    if (!stage || !demo) return
    const matchCorners = reflow() ? previewCorners(stage) : undefined
    const resize = matchCorners && new ResizeObserver(() => matchCorners())
    resize?.observe(stage)
    const stopFit = !reflow() && fitPreview(demo, stage, { layoutWidth: 34 * 16 })
    let root = stage.firstElementChild
    let ready = !!stage.querySelector("[data-slot]")
    const observer = new MutationObserver(() => {
      const nextRoot = stage.firstElementChild
      if (root !== nextRoot) matchCorners?.()
      const nextReady = !!stage.querySelector("[data-slot]")
      if (ready && nextReady && root === nextRoot) setChanged(true)
      root = nextRoot
      ready = nextReady
    })
    observer.observe(stage, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        "aria-label",
        "aria-pressed",
        "aria-checked",
        "aria-expanded",
        "aria-selected",
        "data-state",
        "data-status",
      ],
    })
    const unsubscribe = agent.subscribe(() => setChanged(true))
    return () => {
      observer.disconnect()
      resize?.disconnect()
      if (stopFit) stopFit()
      unsubscribe()
    }
  })

  const restore = (hash: string) => {
    setValues((draft) => {
      Object.assign(draft, readControls(props.item.controls, hash))
    })
    setRevision((n) => n + 1)
    setFilm(false)
    setChanged(false)
  }
  onSettled(() => {
    const sync = () => {
      if (!isCustomization(location.hash)) return
      restore(location.hash)
      setCustomize(true)
    }
    addEventListener("hashchange", sync)
    return () => removeEventListener("hashchange", sync)
  })
  const resetDemo = () => {
    if (isCustomization(location.hash)) history.replaceState(history.state, "", location.pathname + location.search)
    restore("")
  }
  usePageCommands(() => [
    ...(hasControls()
      ? [
          {
            id: "share-playground",
            label: "Copy playground link",
            detail: "Reopen this demo with the same controls",
            keywords: ["customize", "settings", "share"],
            run: () => notifyCopy(share(), "Copied playground link"),
          },
        ]
      : []),
    ...(canReset()
      ? [
          {
            id: "reset",
            label: "Reset demo",
            detail: "Back to its starting state and default controls",
            key: "r",
            keywords: ["reset", "restart", "clear", "demo"],
            run: resetDemo,
          },
        ]
      : []),
  ])

  const [expanded, setExpanded] = createSignal(false)
  let expandButton: HTMLButtonElement | undefined
  const closeExpanded = () => {
    setExpanded(false)
    expandButton?.focus()
  }
  const isTemplate = () => props.item.layer === "template"

  const ExpandButton = () => (
    <Show when={isTemplate()}>
      <button
        ref={expandButton}
        type="button"
        class="stage-pill-btn stage-pill-ghost demo-preview-link"
        aria-label={`Expand ${props.item.title} full page`}
        aria-expanded={expanded() ? "true" : "false"}
        onClick={() => setExpanded(true)}
      >
        <ExpandIcon />
        <span>Full page</span>
      </button>
    </Show>
  )

  const ResetButton = () => (
    <button
      type="button"
      class={["stage-pill-btn", "stage-pill-ghost", "demo-reset", { "is-hidden": !canReset() }]}
      disabled={!canReset()}
      aria-label="Reset demo"
      onClick={resetDemo}
    >
      <ResetIcon />
      <span>Reset</span>
    </button>
  )

  const FilmToggle = () => (
    <Show when={frameFor.has(props.item.name)}>
      <FilmSwitch title={props.item.title} film={film()} onChange={setFilm} />
    </Show>
  )

  return (
    <section class="playground" aria-label={`${props.item.title} playground`}>
      <div class={["frame", { "frame-block": !!props.item.showcase, "frame-solo": !props.item.showcase }]}>
        <div class="stage">
          <div
            class={["stage-demo", { "fit-preview-frame": !reflow() }]}
            data-sodium-block={props.item.showcase ? "" : undefined}
            ref={demo}
            inert={film()}
            onPointerDown={(event) => {
              if (
                (event.target as Element).closest(
                  "button, input, textarea, select, [role=button], [role=slider], [role=option], [role=tab], [role=radio], [role=checkbox], [role=switch], [data-slot=resize-handle]",
                )
              )
                setChanged(true)
            }}
            onInput={() => setChanged(true)}
            onKeyDown={(event) => {
              if (
                [
                  "Enter",
                  " ",
                  "ArrowUp",
                  "ArrowDown",
                  "ArrowLeft",
                  "ArrowRight",
                  "Home",
                  "End",
                  "Delete",
                  "Backspace",
                ].includes(event.key)
              )
                setChanged(true)
            }}
          >
            <div
              class="fit-preview-content"
              style={reflow() ? { position: "static", transform: "none", width: "100%", "min-width": "0" } : undefined}
              ref={fit}
            >
              <For each={[revision()]}>
                {() => (
                  <Errored fallback={(error) => <DemoError error={error()} retry={resetDemo} />}>
                    <FullPageStage
                      expanded={expanded()}
                      item={props.item}
                      settings={settings()}
                      onClose={closeExpanded}
                    >
                      <DesktopPreview viewport={props.item.viewport}>
                        <Show
                          when={isTemplate()}
                          fallback={
                            <Loading fallback={<StageSkeleton item={props.item} />}>
                              <Dynamic component={props.pg.Demo} v={values} />
                            </Loading>
                          }
                        >
                          <TemplateViewport expanded={expanded()}>
                            <Loading fallback={<StageSkeleton item={props.item} />}>
                              <Dynamic component={props.pg.Demo} v={values} />
                            </Loading>
                          </TemplateViewport>
                        </Show>
                      </DesktopPreview>
                    </FullPageStage>
                  </Errored>
                )}
              </For>
            </div>
          </div>
          <Show when={frameFor.get(props.item.name)}>{(id) => <FilmSeam film={id()} open={film()} />}</Show>
        </div>
        <Show
          when={hasControls()}
          fallback={
            <div class="demo-toolbar demo-toolbar-compact" data-agent-hidden>
              <FilmToggle />
              <ResetButton />
              <ExpandButton />
              <PreviewLink id={props.item.name} settings={settings()} />
            </div>
          }
        >
          <Collapsible open={customize()} onOpenChange={setCustomize} data-agent-hidden>
            <div class="demo-toolbar" data-agent-hidden>
              <FilmToggle />
              <CollapsibleTrigger class="demo-customize-toggle doc-disclosure-toggle">
                <Chevron />
                Customize
              </CollapsibleTrigger>
              <ResetButton />
              <ExpandButton />
              <PreviewLink id={props.item.name} settings={settings()} />
            </div>
            <CollapsiblePanel keepMounted class="customize-panel">
              <aside class="inspector" aria-label="Controls">
                <div class="inspector-controls">
                  <For each={props.item.controls ?? []}>
                    {(control) => (
                      <ControlField
                        control={control}
                        value={values[control.name]}
                        onChange={(v) => set(control.name, v)}
                      />
                    )}
                  </For>
                </div>
                <div class="inspector-share">
                  <span>Only these control settings are shared.</span>
                  <CopyButton label="Copy playground link" text={share} />
                </div>
              </aside>
            </CollapsiblePanel>
          </Collapsible>
        </Show>
      </div>
      <CodeInstallPanel
        item={props.item}
        api={props.api}
        failed={props.failed}
        retry={props.retry}
        settings={settings()}
        snippet={(usage) => props.pg.snippet?.(values, framework(), usage) ?? usage}
      />
      <Show when={props.api}>
        {(api) => <input type="hidden" id="agent-steps" value={JSON.stringify(api().steps)} data-agent-hidden />}
      </Show>
    </section>
  )
}

function Chevron() {
  return (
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
  )
}

function Connections(props: { label: string; items: RegistryItem[]; uiSdk?: FrameworkDocs["uiSdk"] }) {
  return (
    <Show when={props.items.length || props.uiSdk?.length}>
      <nav aria-label={props.label} class="item-connections">
        <strong>{props.label}</strong>
        <dl class="item-relations">
          <For each={LAYER_LABELS}>
            {([layer, label]) => <ItemLinks label={label} items={props.items.filter((item) => item.layer === layer)} />}
          </For>
          <Show when={props.uiSdk?.length}>
            <div class="item-relation">
              <dt>UI SDK</dt>
              <dd>
                <For each={props.uiSdk}>
                  {(control) => (
                    <a class="sdk-control" href={control.docs} target="_blank" rel="noopener">
                      {control.module} <ArrowIcon />
                    </a>
                  )}
                </For>
              </dd>
            </div>
          </Show>
        </dl>
      </nav>
    </Show>
  )
}

function InstallLinks(props: { label: string; items: RegistryItem[] }) {
  return (
    <Show when={props.items.length}>
      <p>
        <strong>{props.label}</strong>{" "}
        <For each={props.items}>
          {(item, i) => (
            <>
              {i() ? ", " : ""}
              <a href={item.layer ? itemHref(item) : `/r/${framework()}/${item.name}.json`}>{item.title}</a>
            </>
          )}
        </For>
      </p>
    </Show>
  )
}

type PanelMode = "code" | "install" | "parts"

function CodeInstallPanel(props: {
  item: RegistryItem
  api?: ApiDocs
  failed: boolean
  retry: () => void
  settings?: string
  snippet?: (usage: string) => string
}) {
  const [expanded, setExpanded] = createSignal(false)
  const [mode, setMode] = createSignal<PanelMode>("code")
  const [source, setSource] = createSignal<"snippet" | "complete">("snippet")
  const panelId = () => `playground-details-${props.item.name}`
  const docs = () => props.api?.sources[framework()]
  const example = useSource(() => (source() === "complete" ? docs()?.example : undefined))
  const loadingExample = () => source() === "complete" && !example.data()
  const extra = () => example.data()?.dependencies ?? []
  const parts = createMemo(() => partsOf(props.item.name))
  const consumers = createMemo(() => usedBy(props.item.name))
  const connected = createMemo(() => parts().length > 0 || consumers().length > 0 || !!docs()?.uiSdk.length)
  const required = createMemo(() =>
    installItems(props.item.name, tokenSystem()).filter((item) => item.name !== props.item.name),
  )
  const exampleOnly = createMemo(() =>
    extra().length
      ? installItems(props.item.name, tokenSystem(), extra()).filter(
          (item) => item.name !== props.item.name && !required().includes(item),
        )
      : [],
  )
  let selector: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => selector,
    () => indicator,
    source,
  )
  const toggle = (next: PanelMode) => {
    if (expanded() && mode() === next) setExpanded(false)
    else {
      setMode(next)
      setExpanded(true)
    }
  }
  const shown = (value: PanelMode) => expanded() && mode() === value
  const usageCode = () => {
    if (!props.api) return ""
    const usage = usageFor(props.api, framework()) ?? ""
    const snippet = props.snippet?.(usage) ?? usage
    const names = props.api.parts ?? [props.item.title]
    return `import { ${names.join(", ")} } from "@/components/ui/${props.item.name}"\n\n${snippet}`
  }
  const copyCode = () => example.data()?.code ?? usageCode()
  const prompt = () =>
    installPrompt(
      props.item.name,
      siteUrl(),
      framework(),
      tokenSystem(),
      extra(),
      source() === "complete" ? "Complete example" : undefined,
    )
  const fw = () => FRAMEWORK_INFO[framework()].label
  usePageCommands(() => [
    {
      id: "copy-prompt",
      label: `Copy install prompt for ${props.item.title}`,
      detail: `Paste into your coding agent (${fw()})`,
      key: "p",
      keywords: ["copy", "prompt", "agent", "install"],
      run: () => !loadingExample() && notifyCopy(prompt(), `Copied install prompt for ${props.item.title}`),
    },
    {
      id: "copy-code",
      label: "Copy code",
      detail: `${source() === "complete" ? "Complete example" : "Usage"} in ${fw()}`,
      key: "c",
      keywords: ["copy", "code", "snippet", "usage"],
      run: () =>
        props.api && !loadingExample() && notifyCopy(copyCode(), `Copied ${props.item.title} code`, inviteStar),
    },
    {
      id: "show-code",
      label: shown("code") ? "Hide code" : "Show code",
      detail: "Usage and the complete example",
      keywords: ["code", "source", "example", "usage"],
      run: () => {
        toggle("code")
        revealPanel()
      },
    },
    {
      id: "show-install",
      label: shown("install") ? "Hide installation" : "Show installation",
      detail: "Required items and source files",
      keywords: ["install", "files", "setup", "shadcn", "dependencies"],
      run: () => {
        toggle("install")
        revealPanel()
      },
    },
    ...(connected()
      ? [
          {
            id: "show-parts",
            label: shown("parts") ? "Hide parts" : "Show parts",
            detail: "What it uses and where it appears",
            keywords: ["parts", "dependencies", "composition", "used by", "built from"],
            run: () => {
              toggle("parts")
              revealPanel()
            },
          },
        ]
      : []),
  ])
  let root: HTMLDivElement | undefined
  const revealPanel = () => requestAnimationFrame(() => root?.scrollIntoView({ block: "nearest", behavior: "smooth" }))

  onSettled(() => {
    const syncHash = () => {
      if (location.hash === "#parts") {
        setMode("parts")
        setExpanded(true)
      } else if (location.hash === "#installation") {
        setMode("install")
        setExpanded(true)
      } else if (location.hash === "#example" || location.hash === "#usage") {
        setMode("code")
        setSource(location.hash === "#example" ? "complete" : "snippet")
        setExpanded(true)
      }
    }
    syncHash()
    addEventListener("hashchange", syncHash)
    return () => removeEventListener("hashchange", syncHash)
  })
  createEffect(connected, (hasParts) => {
    if (!hasParts || location.hash !== "#parts") return
    const frame = requestAnimationFrame(() => root?.scrollIntoView({ block: "nearest", behavior: "instant" }))
    return () => cancelAnimationFrame(frame)
  })

  return (
    <Collapsible
      ref={root}
      open={expanded() && (mode() !== "parts" || connected())}
      onOpenChange={setExpanded}
      class="playground-code"
      aria-label="Source and composition"
      data-agent-hidden
    >
      <header class="playground-code-toolbar">
        <div class="playground-code-selector">
          <FrameworkSwitch />
          <button
            type="button"
            class="playground-code-toggle"
            id="code"
            aria-controls={panelId()}
            aria-expanded={shown("code") ? "true" : "false"}
            onClick={() => toggle("code")}
          >
            <Chevron />
            Code
          </button>
          <button
            type="button"
            class="doc-disclosure-toggle"
            id="installation"
            aria-controls={panelId()}
            aria-expanded={shown("install") ? "true" : "false"}
            onClick={() => toggle("install")}
          >
            <Chevron />
            Install
          </button>
          <Show when={connected()}>
            <button
              type="button"
              class="doc-disclosure-toggle"
              id="parts"
              aria-controls={panelId()}
              aria-expanded={shown("parts") ? "true" : "false"}
              onClick={() => toggle("parts")}
            >
              <Chevron />
              Parts
            </button>
          </Show>
        </div>
        <div class="playground-code-actions">
          <CopyButton
            disabled={!props.api || loadingExample()}
            label="Copy code"
            variant="outline"
            text={copyCode}
            onCopied={inviteStar}
          />
          <CopyButton
            disabled={loadingExample()}
            label="Copy prompt"
            variant="primary"
            icon={<SparkIcon />}
            text={prompt}
          />
        </div>
      </header>
      <CollapsiblePanel keepMounted id={panelId()} class="playground-snippet-panel">
        <Show when={mode() === "parts"}>
          <div class="component-parts">
            <Connections label="Built from" items={parts()} uiSdk={docs()?.uiSdk} />
            <Connections label="Used by" items={consumers()} />
          </div>
        </Show>
        <Show when={mode() === "install"}>
          <div class="component-install">
            <div class="component-install-intro">
              <p>
                <a href="/docs">Set up Sodium</a> once, then copy the source files into your project.
              </p>
              <TokenSystemSwitch />
            </div>
            <PreviewLinks id={props.item.name} settings={props.settings} />
            <Show when={framework() === "react" && tokenSystem() === "css"}>
              <TextBlock
                text={`npx shadcn@latest add ${[...extra(), props.item.name].map((name) => siteUrl() + "/r/react/" + name + ".json").join(" ")}`}
              />
            </Show>
            <InstallLinks label="Required" items={required()} />
            <InstallLinks label="Complete example only" items={exampleOnly()} />
            <Show when={docs()} fallback={<LoadFallback failed={props.failed} retry={props.retry} />}>
              {(d) => <SourceFilesTabs files={d().files} />}
            </Show>
          </div>
        </Show>
        <Show when={mode() === "code"}>
          <div class="component-code-content">
            <div ref={selector} class="segmented component-source-selector" role="group" aria-label="Code example">
              <span class="nav-indicator segmented-indicator" ref={indicator} aria-hidden="true" />
              <button
                type="button"
                id="usage"
                aria-pressed={source() === "snippet" ? "true" : "false"}
                onClick={() => setSource("snippet")}
              >
                Usage
              </button>
              <button
                type="button"
                id="example"
                aria-pressed={source() === "complete" ? "true" : "false"}
                onClick={() => setSource("complete")}
              >
                Complete
              </button>
            </div>
            <Show
              when={source() === "snippet"}
              fallback={
                <Show
                  when={example.data()}
                  fallback={
                    <LoadFallback
                      failed={props.failed || example.failed()}
                      retry={() => (props.failed ? props.retry() : example.retry())}
                    />
                  }
                >
                  {(code) => <CodeBlock source={code()} class="viewer-source" />}
                </Show>
              }
            >
              <Show when={props.api} fallback={<LoadFallback failed={props.failed} retry={props.retry} />}>
                <pre id={`playground-code-${props.item.name}`} class="playground-snippet" tabindex={0}>
                  <code>{usageCode()}</code>
                </pre>
              </Show>
            </Show>
          </div>
        </Show>
      </CollapsiblePanel>
    </Collapsible>
  )
}

function VariantFit(props: { layoutWidth: number; reflow: boolean; children: JSX.Element }) {
  let frame: HTMLDivElement | undefined
  let fit: HTMLDivElement | undefined
  createEffect(
    () => [props.reflow, props.layoutWidth] as const,
    ([reflow, layoutWidth]) => {
      if (!reflow && frame && fit) return fitPreview(frame, fit, { layoutWidth })
    },
  )
  return (
    <div
      class={props.reflow ? undefined : "fit-preview-frame"}
      style={props.reflow ? { width: "100%", "min-width": "0" } : undefined}
      ref={frame}
    >
      <div
        class="fit-preview-content"
        style={props.reflow ? { position: "static", transform: "none", width: "100%", "min-width": "0" } : undefined}
        ref={fit}
      >
        {props.children}
      </div>
    </div>
  )
}

function VariantView(props: {
  layoutWidth: number
  reflow: boolean
  item: RegistryItem
  variant: Variant
  load?: SourceLoader
  failed: boolean
  retry: () => void
}) {
  const [open, setOpen] = createSignal(false)
  const [code, setCode] = createSignal(false)
  const variant = useSource(() => (code() && open() ? props.load : undefined))
  onSettled(() => {
    const syncHash = () => {
      const id = "variant-" + props.variant.name
      if (location.hash !== "#" + id) return
      setOpen(true)
      requestAnimationFrame(() => {
        if (location.hash === "#" + id) document.getElementById(id)?.scrollIntoView({ block: "start" })
      })
    }
    syncHash()
    addEventListener("hashchange", syncHash)
    return () => removeEventListener("hashchange", syncHash)
  })
  return (
    <Collapsible
      open={open()}
      onOpenChange={setOpen}
      class="variant"
      id={`variant-${props.variant.name}`}
      data-agent-hidden
    >
      <CollapsibleTrigger class="variant-preview-toggle">
        <Chevron />
        <span>{props.variant.title}</span>
        <span class="variant-intent" aria-hidden="true">
          Preview
        </span>
      </CollapsibleTrigger>
      <CollapsiblePanel class="variant-preview-panel">
        <div class="variant-details">
          <div class="preview preview-variant" data-agent-hidden>
            <VariantFit layoutWidth={props.layoutWidth} reflow={props.reflow}>
              <Errored fallback={(error, reset) => <DemoError error={error()} retry={reset} />}>
                <Loading fallback={<div class="skeleton variant-skeleton" data-preview-loading />}>
                  <Dynamic component={previewDemos[props.item.name + "/" + props.variant.name]} />
                </Loading>
              </Errored>
            </VariantFit>
          </div>
          <Collapsible open={code()} onOpenChange={setCode}>
            <div class="variant-actions">
              <CollapsibleTrigger class="variant-code-toggle" aria-label={`${props.variant.title} code`}>
                <CodeIcon />
                <span>Code</span>
              </CollapsibleTrigger>
              <PreviewLink id={props.item.name + "/" + props.variant.name} />
            </div>
            <CollapsiblePanel class="variant-code-panel">
              <Show
                when={variant.data()}
                fallback={
                  <LoadFallback
                    failed={props.failed || variant.failed()}
                    retry={() => (props.failed ? props.retry() : variant.retry())}
                  />
                }
              >
                {(source) => (
                  <>
                    <Show when={source().dependencies.length}>
                      <p>
                        Also install{" "}
                        <For each={source().dependencies}>
                          {(name, index) => (
                            <>
                              {index() ? ", " : ""}
                              <a href={itemHref(getItem(name)!)}>{getItem(name)!.title}</a>
                            </>
                          )}
                        </For>
                      </p>
                    </Show>
                    <CopyButton
                      label={`Copy ${props.variant.title} install prompt`}
                      text={() =>
                        installPrompt(
                          props.item.name,
                          siteUrl(),
                          framework(),
                          tokenSystem(),
                          source().dependencies,
                          props.variant.title,
                        )
                      }
                    />
                    <PreviewLinks id={props.item.name + "/" + props.variant.name} />
                    <CodeBlock source={source()} class="variant-code" />
                  </>
                )}
              </Show>
            </CollapsiblePanel>
          </Collapsible>
        </div>
      </CollapsiblePanel>
    </Collapsible>
  )
}

function ControlField(props: { control: Control; value: any; onChange: (value: any) => void }) {
  const control = () => props.control
  return (
    <div class="control">
      <Show when={control().kind === "select" && (control() as Extract<Control, { kind: "select" }>)}>
        {(c) => (
          <Select
            items={c().options.map((o) => ({ value: o, label: o }))}
            value={props.value}
            onValueChange={(v) => v != null && props.onChange(v)}
          >
            <SelectLabel class="control-label">{c().name}</SelectLabel>
            <SelectTrigger aria-label={c().name} />
            <SelectContent>
              <For each={c().options}>{(o) => <SelectItem value={o}>{o}</SelectItem>}</For>
            </SelectContent>
          </Select>
        )}
      </Show>
      <Show when={control().kind === "boolean"}>
        <label>
          <span class="control-label">{control().name}</span>
          <span class="control-switch">
            <span aria-hidden="true">{props.value ? "On" : "Off"}</span>
            <Switch size="sm" aria-label={control().name} checked={props.value} onCheckedChange={props.onChange} />
          </span>
        </label>
      </Show>
      <Show when={control().kind === "text"}>
        <label>
          <span class="control-label">{control().name}</span>
          <Input size="sm" value={props.value} onValueChange={(v) => props.onChange(v)} />
        </label>
      </Show>
    </div>
  )
}

function StageSkeleton(props: { item: RegistryItem }) {
  const kind = () => (!props.item.showcase ? "component" : props.item.category === "Motion" ? "motion" : "block")
  return (
    <div class="stage-skeleton" data-kind={kind()} role="status" aria-label="Loading demo" data-agent-hidden>
      <Show
        when={kind() === "block"}
        fallback={
          <>
            <span />
            <span />
          </>
        }
      >
        <div class="stage-skeleton-head">
          <span />
          <span />
        </div>
        <div class="stage-skeleton-stats">
          <span />
          <span />
          <span />
        </div>
        <div class="stage-skeleton-body">
          <For each={[0, 1, 2]}>
            {() => (
              <div>
                <span />
                <span />
                <span />
              </div>
            )}
          </For>
        </div>
      </Show>
    </div>
  )
}

function DemoError(props: { error: unknown; retry: () => void }) {
  const offline = () => typeof navigator !== "undefined" && !navigator.onLine
  return (
    <div class="load-error demo-error" role="alert" data-agent-hidden>
      <p>{offline() ? "You're offline, so this demo couldn't load." : "This demo stopped working."}</p>
      <button type="button" class="load-error-retry" onClick={() => props.retry()}>
        <ResetIcon />
        Restart demo
      </button>
    </div>
  )
}

export { ComponentDocs as ComponentPage }
