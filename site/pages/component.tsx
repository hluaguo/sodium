import { createEffect, createMemo, createSignal, Errored, For, Loading, onSettled, Show } from "solid-js"
import { createStore } from "solid-js"
import { Dynamic, type JSX } from "@solidjs/web"
import { installPrompt } from "@registry/agent-docs"
import { FRAMEWORK_INFO, getItem, installItems, type Control, type RegistryItem } from "@registry/registry"
import { variantsFor, type Variant } from "@registry/variants"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/solid/collapsible"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { agent } from "../agent"
import { navigate } from "../router"
import { usePageCommands } from "../lib/commands"
import { notifyCopy } from "../lib/notify"
import { suggestPages } from "../lib/suggest"
import { CodeBlock, TextBlock } from "../lib/code"
import { CopyButton, SparkIcon } from "../lib/copy"
import {
  getCachedDocs,
  getCachedVariants,
  loadDocs,
  loadVariants,
  type DocsData,
  type FrameworkDocs,
  type ExampleComponent,
  type VariantComponents,
} from "../lib/docs-cache"
import { fitPreview } from "../lib/fit-preview"
import { framework, FrameworkSwitch } from "../lib/framework"
import { tokenSystem, TokenSystemSwitch } from "../lib/token-system"
import { COMPONENT_FAMILIES, familyItems, familyOf, itemHref, orderedBlocks, TEMPLATES } from "../lib/discovery"
import { ArrowLeftIcon, ArrowRightIcon, CodeIcon, ResetIcon } from "../lib/icons"
import { useSegmentedIndicator } from "../lib/motion"
import { playgrounds } from "../playgrounds"
import "./component-docs.css"

const siteUrl = () => location.origin
const orderedComponents = COMPONENT_FAMILIES.flatMap(familyItems)

function ComponentPage(props: { name: string }) {
  const item = createMemo(() => getItem(props.name))

  return (
    <Show when={item()} keyed fallback={<NotFound name={props.name} />}>
      {(it) => <ComponentDocs item={it} />}
    </Show>
  )
}

function SourceFilesTabs(props: { files: { target: string; code: string; html: string }[] }) {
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
      <Show when={current()}>
        {(file) => <CodeBlock title={file().target} html={file().html} code={file().code} class="source" />}
      </Show>
    </div>
  )
}

function ComponentDocs(props: { item: RegistryItem }) {
  const [all, setAll] = createSignal<DocsData | null>(null)
  const [variantComponents, setVariantComponents] = createSignal<VariantComponents | null>(null)
  const [failed, setFailed] = createSignal(false)
  const [attempt, setAttempt] = createSignal(0)
  const retry = () => {
    setFailed(false)
    setAttempt((n) => n + 1)
  }
  const variants = createMemo(() => variantsFor(props.item.name))
  const docs = () => all()?.[framework()] ?? null
  // Step cleanly within the same collection.
  const isTemplate = () => props.item.layer === "template"
  const siblings = createMemo(() =>
    isTemplate() ? TEMPLATES : props.item.block ? orderedBlocks : orderedComponents,
  )
  const index = createMemo(() => siblings().findIndex((c) => c.name === props.item.name))
  const prev = createMemo(() => siblings()[index() - 1])
  const next = createMemo(() => siblings()[index() + 1])
  const group = () => props.item.block?.group ?? familyOf(props.item)
  const hrefOf = itemHref
  const kind = () => (isTemplate() ? "template" : props.item.block ? "block" : "component")
  const collection = () =>
    isTemplate()
      ? { href: "/templates", title: "Templates" }
      : props.item.block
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
      id: "markdown",
      label: `Open ${props.item.title} as Markdown`,
      detail: `The ${FRAMEWORK_INFO[framework()].label} docs agents read, in a new tab`,
      keywords: ["markdown", "md", "agent", "docs", "llms"],
      run: () => window.open(`/r/${framework()}/${props.item.name}.md`, "_blank", "noopener"),
    },
  ])

  createEffect(
    () => [props.item.name, attempt()] as const,
    ([name]) => {
      let stale = false
      const cachedDocs = getCachedDocs(name)
      const cachedVariants = getCachedVariants(name)
      setAll(cachedDocs ?? null)
      setVariantComponents(cachedVariants ?? null)
      const fail = () => {
        if (!stale) setFailed(true)
      }
      if (!cachedVariants && variantsFor(name).length) {
        loadVariants(name).then((loaded) => {
          if (!stale) setVariantComponents(loaded)
        }, fail)
      }
      if (!cachedDocs) {
        loadDocs(name).then((data) => {
          if (!stale) setAll(data)
        }, fail)
      }
      return () => {
        stale = true
      }
    },
  )

  return (
    <article class={["doc", "component-doc", { "doc-block": !!props.item.block }]}>
      <header class="doc-head" data-agent-hidden>
        <p class="eyebrow">
          <a href={collection().href}>{collection().title}</a>{" "}
          <Show when={!isTemplate()}>
            <span aria-hidden="true">/</span>{" "}
            <a href={`${collection().href}?group=${encodeURIComponent(group())}`}>{group()}</a>
          </Show>
        </p>
        <h1>{props.item.title}</h1>
        <p class="lede">{props.item.description}</p>
      </header>

      <Show
        when={playgrounds[props.item.name]}
        fallback={
          <div class="playground">
            <CodeInstallPanel
              item={props.item}
              docs={docs()}
              failed={failed()}
              retry={retry}
              snippet={() => docs()?.usage?.code ?? docs()?.files[0]?.code ?? ""}
            />
          </div>
        }
      >
        {(pg) => <PlaygroundView item={props.item} pg={pg()} docs={docs()} failed={failed()} retry={retry} />}
      </Show>

      <Show when={variants().length}>
        <section id="variants" class="reveal">
          <h2 data-agent-hidden>Variants</h2>
          <div class="variants">
            <For each={variants()}>
              {(variant) => (
                <VariantView
                  layoutWidth={props.item.name === "navbar" ? 48 * 16 : 34 * 16}
                  variant={variant}
                  Example={variantComponents()?.[variant.name]}
                  source={docs()?.variants?.find((v) => v.name === variant.name)}
                  failed={failed()}
                  retry={retry}
                />
              )}
            </For>
          </div>
        </section>
      </Show>

      <Show
        when={
          props.item.props?.length || props.item.attributes?.length || props.item.agent || props.item.keyboard?.length
        }
      >
        <section id="api" class="component-api" data-agent-hidden>
          <h2>API</h2>

          <Show when={props.item.props?.length}>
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
                    <For each={props.item.props}>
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
                          <td>{p.default ? <code>{p.default}</code> : <span class="muted">–</span>}</td>
                          <td>{p.description}</td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            </section>
          </Show>

          <Show when={props.item.attributes?.length}>
            <section id="styling" class="api-part">
              <h3>Styling</h3>
              <p class="small muted">
                <code>@layer sodium</code> · <a href="/docs#theming">Theme and customization</a>
              </p>
              <ul class="attr-list">
                <For each={props.item.attributes}>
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

          <Show when={props.item.agent}>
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

          <Show when={props.item.keyboard?.length}>
            <section id="keyboard" class="api-part">
              <h3>Keyboard</h3>
              <div class="table-wrap">
                <table class="keys">
                  <tbody>
                    <For each={props.item.keyboard}>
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

function PlaygroundView(props: {
  item: RegistryItem
  pg: (typeof playgrounds)[string]
  docs: FrameworkDocs | null
  failed: boolean
  retry: () => void
}) {
  const [values, setValues] = createStore<Record<string, any>>((draft: Record<string, any>) => {
    for (const control of props.item.controls ?? []) draft[control.name] = control.default
  }, {})
  const [changed, setChanged] = createSignal(false)
  const set = (name: string, value: unknown) => {
    setValues((draft) => {
      draft[name] = value
    })
    setChanged(true)
  }
  const [revision, setRevision] = createSignal(0)
  let demo: HTMLDivElement | undefined
  let fit: HTMLDivElement | undefined
  const hasControls = () => Boolean(props.item.controls?.length)

  onSettled(() => {
    const stage = fit
    if (!stage || !demo) return
    const stopFit = fitPreview(demo, stage, { layoutWidth: props.item.block ? 64 * 16 : 34 * 16 })
    let root = stage.firstElementChild
    let ready = !!stage.querySelector("[data-slot]")
    // Composite actions can update rendered content without publishing a value change.
    const observer = new MutationObserver(() => {
      const nextRoot = stage.firstElementChild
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
      stopFit()
      unsubscribe()
    }
  })

  const resetDemo = () => {
    setValues((draft) => {
      for (const control of props.item.controls ?? []) draft[control.name] = control.default
    })
    setRevision((n) => n + 1)
    setChanged(false)
  }
  usePageCommands(() =>
    changed()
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
      : [],
  )

  const ResetButton = () => (
    <button
      type="button"
      class={["stage-pill-btn", "stage-pill-ghost", "demo-reset", { "is-hidden": !changed() }]}
      disabled={!changed()}
      aria-label="Reset demo"
      onClick={resetDemo}
    >
      <ResetIcon />
      <span>Reset</span>
    </button>
  )

  return (
    <section class="playground" aria-label={`${props.item.title} playground`}>
      <div class={["frame", { "frame-block": !!props.item.block, "frame-solo": !props.item.block }]}>
        <div class="stage">
          <div
            class="stage-demo fit-preview-frame"
            data-sodium-block={props.item.block ? "" : undefined}
            ref={demo}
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
            <div class="fit-preview-content" ref={fit}>
              <For each={[revision()]}>
                {() => (
                  <Errored fallback={(error) => <DemoError error={error()} retry={resetDemo} />}>
                    <Loading fallback={<StageSkeleton item={props.item} />}>
                      <Dynamic component={props.pg.Demo} v={values} />
                    </Loading>
                  </Errored>
                )}
              </For>
            </div>
          </div>
        </div>
        <Show
          when={hasControls()}
          fallback={
            <div class="demo-toolbar demo-toolbar-compact" data-agent-hidden>
              <ResetButton />
            </div>
          }
        >
          <Collapsible data-agent-hidden>
            <div class="demo-toolbar" data-agent-hidden>
              <CollapsibleTrigger class="demo-customize-toggle doc-disclosure-toggle">
                <Chevron />
                Customize
              </CollapsibleTrigger>
              <ResetButton />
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
              </aside>
            </CollapsiblePanel>
          </Collapsible>
        </Show>
      </div>
      <CodeInstallPanel
        item={props.item}
        docs={props.docs}
        failed={props.failed}
        retry={props.retry}
        snippet={() => props.pg.snippet(values, framework())}
      />
      <input type="hidden" id="agent-steps" value={props.pg.steps} data-agent-hidden />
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

/** One source and installation area: code variants don't remount the preview. */
function CodeInstallPanel(props: {
  item: RegistryItem
  docs: FrameworkDocs | null
  failed: boolean
  retry: () => void
  snippet: () => string
}) {
  const [expanded, setExpanded] = createSignal(false)
  const [mode, setMode] = createSignal<"code" | "install">("code")
  const [source, setSource] = createSignal<"snippet" | "complete">("snippet")
  const panelId = () => `playground-details-${props.item.name}`
  const required = createMemo(() => installItems(props.item.name, tokenSystem()).slice(0, -1))
  let selector: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => selector,
    () => indicator,
    source,
  )
  const toggle = (next: "code" | "install") => {
    if (expanded() && mode() === next) setExpanded(false)
    else {
      setMode(next)
      setExpanded(true)
    }
  }
  const shown = (value: "code" | "install") => expanded() && mode() === value
  const usageCode = () => {
    const snippet = props.snippet()
    if (!snippet || !playgrounds[props.item.name]) return props.docs?.usage?.code ?? snippet
    const names = props.item.parts ?? [props.item.title]
    return `import { ${names.join(", ")} } from "@/components/ui/${props.item.name}"\n\n${snippet}`
  }
  const copyCode = () => (source() === "complete" ? (props.docs?.example?.code ?? usageCode()) : usageCode())
  const prompt = () => installPrompt(props.item.name, siteUrl(), framework(), tokenSystem())
  const fw = () => FRAMEWORK_INFO[framework()].label
  usePageCommands(() => [
    {
      id: "copy-prompt",
      label: `Copy install prompt for ${props.item.title}`,
      detail: `Paste into your coding agent (${fw()})`,
      key: "p",
      keywords: ["copy", "prompt", "agent", "install"],
      run: () => notifyCopy(prompt(), `Copied install prompt for ${props.item.title}`),
    },
    {
      id: "copy-code",
      label: "Copy code",
      detail: `${source() === "complete" ? "Complete example" : "Usage"} in ${fw()}`,
      key: "c",
      keywords: ["copy", "code", "snippet", "usage"],
      run: () => notifyCopy(copyCode(), `Copied ${props.item.title} code`),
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
  ])
  let root: HTMLDivElement | undefined
  const revealPanel = () => requestAnimationFrame(() => root?.scrollIntoView({ block: "nearest", behavior: "smooth" }))

  onSettled(() => {
    // Existing component deep links resolve to the consolidated viewer.
    const syncHash = () => {
      if (location.hash === "#installation") {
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

  return (
    <Collapsible
      ref={root}
      open={expanded()}
      onOpenChange={setExpanded}
      class="playground-code"
      aria-label="Code and installation"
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
        </div>
        <div class="playground-code-actions">
          <CopyButton label="Copy code" variant="outline" text={copyCode} />
          <CopyButton label="Copy prompt" variant="primary" icon={<SparkIcon />} text={prompt} />
        </div>
      </header>
      <CollapsiblePanel keepMounted id={panelId()} class="playground-snippet-panel">
        <Show
          when={mode() === "code"}
          fallback={
            <div class="component-install">
              <div class="component-install-intro">
                <p>
                  <a href="/docs">Set up Sodium</a> once, then copy the component's source files into your project.
                </p>
                <TokenSystemSwitch />
              </div>
              <Show when={framework() === "react" && tokenSystem() === "css"}>
                <TextBlock text={`npx shadcn@latest add ${siteUrl()}/r/react/${props.item.name}.json`} />
              </Show>
              <Show when={required().length}>
                <p>
                  Required:{" "}
                  <For each={required()}>
                    {(d, i) => (
                      <>
                        {i() ? ", " : ""}
                        <a
                          href={
                            d.type !== "registry:ui"
                              ? `/r/${framework()}/${d.name}.json`
                              : itemHref(d)
                          }
                        >
                          {d.title}
                        </a>
                      </>
                    )}
                  </For>
                  .
                </p>
              </Show>
              <Show when={props.docs} fallback={<LoadFallback failed={props.failed} retry={props.retry} />}>
                {(d) => <SourceFilesTabs files={d().files} />}
              </Show>
            </div>
          }
        >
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
              <Show when={props.docs?.example}>
                <button
                  type="button"
                  id="example"
                  aria-pressed={source() === "complete" ? "true" : "false"}
                  onClick={() => setSource("complete")}
                >
                  Complete
                </button>
              </Show>
            </div>
            <Show
              when={source() === "snippet"}
              fallback={
                <Show when={props.docs?.example} fallback={<LoadFallback failed={props.failed} retry={props.retry} />}>
                  {(code) => <CodeBlock html={code().html} code={code().code} class="viewer-source" />}
                </Show>
              }
            >
              <pre id={`playground-code-${props.item.name}`} class="playground-snippet" tabindex={0}>
                <code>{usageCode()}</code>
              </pre>
            </Show>
          </div>
        </Show>
      </CollapsiblePanel>
    </Collapsible>
  )
}

/** A variant stays live and framework-neutral; mount it when the visitor asks for it. */
function VariantFit(props: { layoutWidth: number; children: JSX.Element }) {
  let frame: HTMLDivElement | undefined
  let fit: HTMLDivElement | undefined
  onSettled(() => {
    if (frame && fit) return fitPreview(frame, fit, { layoutWidth: props.layoutWidth })
  })
  return (
    <div class="fit-preview-frame" ref={frame}>
      <div class="fit-preview-content" ref={fit}>
        {props.children}
      </div>
    </div>
  )
}

function VariantView(props: {
  layoutWidth: number
  variant: Variant
  Example?: ExampleComponent
  source?: { code: string; html: string }
  failed: boolean
  retry: () => void
}) {
  const [open, setOpen] = createSignal(false)
  const [code, setCode] = createSignal(false)
  onSettled(() => {
    const syncHash = () => {
      if (location.hash === `#variant-${props.variant.name}`) setOpen(true)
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
            <VariantFit layoutWidth={props.layoutWidth}>
              <Show
                when={props.Example}
                fallback={<LoadFallback class="variant-skeleton" failed={props.failed} retry={props.retry} />}
              >
                {(Ex) => (
                  <Errored fallback={(error, reset) => <DemoError error={error()} retry={reset} />}>
                    <Dynamic component={Ex()} />
                  </Errored>
                )}
              </Show>
            </VariantFit>
          </div>
          <Collapsible open={code()} onOpenChange={setCode}>
            <CollapsibleTrigger class="variant-code-toggle" aria-label={`${props.variant.title} code`}>
              <CodeIcon />
              <span>Code</span>
            </CollapsibleTrigger>
            <CollapsiblePanel class="variant-code-panel">
              <Show when={props.source} fallback={<LoadFallback failed={props.failed} retry={props.retry} />}>
                {(source) => <CodeBlock html={source().html} code={source().code} class="variant-code" />}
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

/** The demo's rough shape while its chunk loads, so the stage keeps its size when the demo arrives. */
function StageSkeleton(props: { item: RegistryItem }) {
  const kind = () => (!props.item.block ? "component" : props.item.category === "Motion" ? "motion" : "block")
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

/** While docs load, a skeleton; if they can't, say so in place and offer another try. */
function LoadFallback(props: { failed: boolean; retry: () => void; class?: string }) {
  return (
    <Show when={props.failed} fallback={<div class={["skeleton", props.class]} />}>
      <div class={["load-error", props.class]} role="alert">
        <p>Couldn't load this part of the page. Check your connection.</p>
        <button type="button" class="load-error-retry" onClick={() => props.retry()}>
          <ResetIcon />
          Try again
        </button>
      </div>
    </Show>
  )
}

/** A demo that throws keeps the rest of the page usable. */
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

function NotFound(props: { name: string }) {
  const matches = createMemo(() => suggestPages(props.name))
  return (
    <article class="doc not-found">
      <h1>No “{props.name}” here</h1>
      <Show
        when={matches().length}
        fallback={
          <p class="lede">
            It may have been renamed. <a href="/components">Browse components</a> or <a href="/blocks">blocks</a>.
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

export { ComponentPage }
