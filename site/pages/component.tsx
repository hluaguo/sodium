import { createEffect, createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js"
import { createStore } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { installPrompt } from "@registry/agent-docs"
import { getItem, resolveDependencies, type Control, type RegistryItem } from "@registry/registry"
import { variantsFor, type Variant } from "@registry/variants"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/solid/collapsible"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { AgentPanel, createAgentRunner } from "../lib/agent-panel"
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
import { framework, FrameworkSwitch } from "../lib/framework"
import { COMPONENT_FAMILIES, familyItems, familyOf, orderedBlocks } from "../lib/discovery"
import { ArrowLeftIcon, ArrowRightIcon, CodeIcon, CursorIcon, ResetIcon, StopIcon } from "../lib/icons"
import { useSegmentedIndicator } from "../lib/motion"
import { playgrounds } from "../playgrounds"
import "./component-docs.css"

const siteUrl = () => location.origin
const orderedPrimitives = COMPONENT_FAMILIES.flatMap(familyItems)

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
      if (activeIndex() >= len) setActiveIndex(0)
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
  const variants = createMemo(() => variantsFor(props.item.name))
  const docs = () => all()?.[framework()] ?? null
  // Step cleanly within the same collection (primitives stay with primitives; blocks stay with blocks).
  const siblings = createMemo(() => (props.item.block ? orderedBlocks : orderedPrimitives))
  const index = createMemo(() => siblings().findIndex((c) => c.name === props.item.name))
  const prev = createMemo(() => siblings()[index() - 1])
  const next = createMemo(() => siblings()[index() + 1])

  createEffect(
    () => props.item.name,
    (name) => {
      let stale = false
      const cachedDocs = getCachedDocs(name)
      const cachedVariants = getCachedVariants(name)
      setAll(cachedDocs ?? null)
      setVariantComponents(cachedVariants ?? null)
      if (!cachedVariants && variantsFor(name).length) {
        void loadVariants(name).then((loaded) => {
          if (!stale) setVariantComponents(loaded)
        })
      }
      if (!cachedDocs) {
        void loadDocs(name).then((data) => {
          if (!stale) setAll(data)
        })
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
          <a href={props.item.block ? "/blocks" : "/components"}>{props.item.block ? "Blocks" : "Components"}</a>{" "}
          <span aria-hidden="true">/</span> {props.item.block?.group ?? familyOf(props.item)}
        </p>
        <h1 data-vt-title={`/${props.item.block ? "blocks" : "components"}/${props.item.name}`}>{props.item.title}</h1>
        <p class="lede">{props.item.description}</p>
      </header>

      <Show when={playgrounds[props.item.name]} fallback={
        <div class="playground">
          <CodeInstallPanel item={props.item} docs={docs()} snippet={() => docs()?.usage?.code ?? docs()?.files[0]?.code ?? ""} />
        </div>
      }>
        {(pg) => <PlaygroundView item={props.item} pg={pg()} docs={docs()} />}
      </Show>

      <Show when={variants().length}>
        <section id="variants" class="reveal">
          <h2 data-agent-hidden>Variants</h2>
          <div class="variants">
            <For each={variants()}>
              {(variant) => (
                <VariantView
                  variant={variant}
                  Example={variantComponents()?.[variant.name]}
                  source={docs()?.variants?.find((v) => v.name === variant.name)}
                />
              )}
            </For>
          </div>
        </section>
      </Show>

      <Show when={props.item.props?.length || props.item.attributes?.length || props.item.agent || props.item.keyboard?.length}>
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
              <p class="muted small">Also supports the element's native props. <a href="/docs#theming">See setup.</a></p>
            </section>
          </Show>

          <Show when={props.item.attributes?.length}>
            <section id="styling" class="api-part">
              <h3>Styling</h3>
              <p class="small muted"><code>@layer sodium</code> · <a href="/docs#theming">Theme and customization</a></p>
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
                      <For each={agentInfo().actions}>{(a, i) => <>{i() > 0 ? ", " : ""}<code>{a}</code></>}</For>
                    </Show>
                  </dd>
                </dl>
                <a class="small muted" href="/docs/agents">Agent bridge reference</a>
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

      <nav class="pager reveal" aria-label={props.item.block ? "Blocks" : "Components"} data-agent-hidden>
        <Show when={prev()} fallback={<span />}>
          {(p) => (
            <a href={`/${p().block ? "blocks" : "components"}/${p().name}`}>
              <span class="pager-dir">
                <ArrowLeftIcon /> Previous
              </span>
              <strong>{p().title}</strong>
            </a>
          )}
        </Show>
        <Show when={next()}>
          {(n) => (
            <a href={`/${n().block ? "blocks" : "components"}/${n().name}`} class="next">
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

function PlaygroundView(props: { item: RegistryItem; pg: (typeof playgrounds)[string]; docs: FrameworkDocs | null }) {
  const [values, setValues] = createStore<Record<string, any>>((draft: Record<string, any>) => {
    for (const control of props.item.controls ?? []) draft[control.name] = control.default
  }, {})
  const [changed, setChanged] = createSignal(false)
  const set = (name: string, value: unknown) => {
    setValues((draft) => { draft[name] = value })
    setChanged(true)
  }
  const [customize, setCustomize] = createSignal(false)
  const customizeId = () => `customize-${props.item.name}`
  const [revision, setRevision] = createSignal(0)
  let demo: HTMLDivElement | undefined
  const runner = createAgentRunner(() => demo)
  const hasControls = () => Boolean(props.item.controls?.length)
  const canRun = () => JSON.parse(props.pg.steps).length > 0

  const resetDemo = () => {
    runner.reset()
    for (const control of props.item.controls ?? []) set(control.name, control.default)
    setRevision((n) => n + 1)
    setChanged(false)
  }

  return (
    <section class="playground" aria-label={`${props.item.title} playground`}>
      <div class="demo-disclosure">
        <div class={["frame", { "frame-block": !!props.item.block, "frame-solo": !props.item.block }]}>
          <div class="demo-toolbar" data-agent-hidden>
            <div class="demo-toolbar-start">
              <Show when={hasControls()}>
                <button
                  type="button"
                  class="demo-customize-toggle doc-disclosure-toggle"
                  aria-expanded={customize() ? "true" : "false"}
                  aria-controls={customizeId()}
                  onClick={() => setCustomize(value => !value)}
                >
                  <Chevron />
                  Customize
                </button>
              </Show>
            </div>
            <div class="demo-toolbar-end">
              <span class="demo-run-result" role="status" aria-live="polite">
                <Show when={runner.result()}>{(r) => (
                  <span class={["agent-status", { ok: r().ok }]} title={r().ok ? "Agent completed" : "Agent call failed"}>
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <Show when={r().ok} fallback={<path d="m5 5 6 6m0-6-6 6" />}><path d="m3.5 8.5 3 3 6-7" /></Show>
                    </svg>
                    <span class="demo-run-result-text">{r().ok ? "Completed" : "Failed"}</span>
                  </span>
                )}</Show>
              </span>
              <button type="button" class={["stage-pill-btn", "stage-pill-ghost", "demo-reset", { "is-hidden": !changed() }]} disabled={!changed()} aria-label="Reset demo" onClick={resetDemo}>
                <ResetIcon />
                <span>Reset</span>
              </button>
              <Show when={canRun()}>
                <button
                  type="button"
                  class={["stage-pill-btn", "demo-run-agent", { busy: runner.running() }]}
                  onClick={() => {
                    if (runner.running()) runner.stop()
                    else {
                      setChanged(true)
                      void runner.run(props.pg.steps)
                    }
                  }}
                  aria-pressed={runner.running() ? "true" : "false"}
                  aria-label={runner.running() ? "Stop agent demo" : "Watch an agent use it"}
                >
                  <Show when={runner.running()} fallback={<CursorIcon />}><StopIcon /></Show>
                  <span>{runner.running() ? "Stop" : "Run agent"}</span>
                </button>
              </Show>
            </div>
          </div>
          <div class="stage">
            <div
              class="stage-demo"
              data-sodium-block={props.item.block ? "" : undefined}
              ref={demo}
              onPointerDown={event => {
                if ((event.target as Element).closest("button, input, textarea, select, [role=button], [role=slider], [role=option], [role=tab], [role=radio], [role=checkbox], [role=switch], [data-slot=resize-handle]")) setChanged(true)
              }}
              onInput={() => setChanged(true)}
              onKeyDown={event => {
                if (["Enter", " ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "Delete", "Backspace"].includes(event.key)) setChanged(true)
              }}
            >
              <For each={[revision()]}>
                {() => (
                  <Loading fallback={<div class="skeleton" />}>
                    <Dynamic component={props.pg.Demo} v={values} />
                  </Loading>
                )}
              </For>
            </div>
          </div>
        </div>
        <Show when={hasControls()}>
          <Collapsible open={customize()} onOpenChange={setCustomize} data-agent-hidden>
            <CollapsiblePanel id={customizeId()} keepMounted class="customize-panel">
              <aside class="inspector" aria-label="Controls">
                <div class="inspector-controls">
                  <For each={props.item.controls ?? []}>
                    {(control) => <ControlField control={control} value={values[control.name]} onChange={(v) => set(control.name, v)} />}
                  </For>
                </div>
              </aside>
            </CollapsiblePanel>
          </Collapsible>
        </Show>
      </div>
      <CodeInstallPanel item={props.item} docs={props.docs} snippet={() => props.pg.snippet(values, framework())} />
      <AgentPanel steps={props.pg.steps} previewKey={`${props.item.name}:${revision()}`} scope={() => demo} runner={runner} onChange={() => setChanged(true)} />
    </section>
  )
}

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m6 4 4 4-4 4" />
    </svg>
  )
}

/** One source and installation area: code variants don't remount the preview. */
function CodeInstallPanel(props: { item: RegistryItem; docs: FrameworkDocs | null; snippet: () => string }) {
  const [expanded, setExpanded] = createSignal(false)
  const [mode, setMode] = createSignal<"code" | "install">("code")
  const [source, setSource] = createSignal<"snippet" | "complete">("snippet")
  const panelId = () => `playground-details-${props.item.name}`
  let selector: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  useSegmentedIndicator(() => selector, () => indicator, source)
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
  const copyCode = () => source() === "complete" ? props.docs?.example?.code ?? usageCode() : usageCode()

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
    <Collapsible open={expanded()} onOpenChange={setExpanded} class="playground-code" aria-label="Code and installation" data-agent-hidden>
      <header class="playground-code-toolbar">
        <div class="playground-code-selector">
          <FrameworkSwitch />
          <button type="button" class="playground-code-toggle" id="code" aria-controls={panelId()} aria-expanded={shown("code") ? "true" : "false"} onClick={() => toggle("code")}>
            <Chevron />
            Code
          </button>
          <button type="button" class="doc-disclosure-toggle" id="installation" aria-controls={panelId()} aria-expanded={shown("install") ? "true" : "false"} onClick={() => toggle("install")}>
            <Chevron />
            Install
          </button>
        </div>
        <div class="playground-code-actions">
          <CopyButton label="Copy code" variant="outline" text={copyCode} />
          <CopyButton label="Copy prompt" variant="primary" icon={<SparkIcon />} text={() => installPrompt(props.item.name, siteUrl(), framework())} />
        </div>
      </header>
      <CollapsiblePanel keepMounted id={panelId()} class="playground-snippet-panel">
        <Show when={mode() === "code"} fallback={
          <div class="component-install">
            <p><a href="/docs">Set up Sodium</a> once, then copy the component's source files into your project.</p>
            <Show when={framework() === "react"}>
              <TextBlock text={`npx shadcn@latest add ${siteUrl()}/r/react/${props.item.name}.json`} />
            </Show>
            <Show when={resolveDependencies(props.item.name).length > 1}>
              <p>Required: <For each={resolveDependencies(props.item.name).slice(0, -1)}>{(d, i) => (
                <>{i() ? ", " : ""}<a href={d.name === "theme" ? "/docs" : `/${d.block ? "blocks" : "components"}/${d.name}`}>{d.title}</a></>
              )}</For>.</p>
            </Show>
            <Show when={props.docs} fallback={<div class="skeleton" />}>
              {(d) => <SourceFilesTabs files={d().files} />}
            </Show>
          </div>
        }>
          <div class="component-code-content">
            <div ref={selector} class="segmented component-source-selector" role="group" aria-label="Code example">
              <span class="nav-indicator segmented-indicator" ref={indicator} aria-hidden="true" />
              <button type="button" id="usage" aria-pressed={source() === "snippet" ? "true" : "false"} onClick={() => setSource("snippet")}>Usage</button>
              <Show when={props.docs?.example}><button type="button" id="example" aria-pressed={source() === "complete" ? "true" : "false"} onClick={() => setSource("complete")}>Complete</button></Show>
            </div>
            <Show when={source() === "snippet"} fallback={
              <Show when={props.docs?.example} fallback={<div class="skeleton" />}>
                {(code) => <CodeBlock html={code().html} code={code().code} class="viewer-source" />}
              </Show>
            }>
              <pre id={`playground-code-${props.item.name}`} class="playground-snippet" tabindex={0}><code>{usageCode()}</code></pre>
            </Show>
          </div>
        </Show>
      </CollapsiblePanel>
      <footer class="playground-code-links"><RegistryLinks name={props.item.name} /></footer>
    </Collapsible>
  )
}

/** A variant stays live and framework-neutral; mount it when the visitor asks for it. */
function VariantView(props: { variant: Variant; Example?: ExampleComponent; source?: { code: string; html: string } }) {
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
    <Collapsible open={open()} onOpenChange={setOpen} class="variant" id={`variant-${props.variant.name}`} data-agent-hidden>
      <CollapsibleTrigger class="variant-preview-toggle">
        <Chevron />
        <span>{props.variant.title}</span>
      </CollapsibleTrigger>
      <CollapsiblePanel class="variant-preview-panel">
        <div class="variant-details">
          <div class="preview preview-variant" data-agent-hidden>
            <Show when={props.Example} fallback={<div class="skeleton variant-skeleton" />}>
              {(Ex) => <Dynamic component={Ex()} />}
            </Show>
          </div>
          <Collapsible open={code()} onOpenChange={setCode}>
            <CollapsibleTrigger class="variant-code-toggle" aria-label={`${props.variant.title} code`}>
              <CodeIcon />
              <span>Code</span>
            </CollapsibleTrigger>
            <CollapsiblePanel class="variant-code-panel">
              <Show when={props.source}>{(source) => <CodeBlock html={source().html} code={source().code} class="variant-code" />}</Show>
            </CollapsiblePanel>
          </Collapsible>
        </div>
      </CollapsiblePanel>
    </Collapsible>
  )
}

/** Downloads and Markdown follow the code selection, not the live demo. */
function RegistryLinks(props: { name: string }) {
  return (
    <>
      <a class="chip-link" href={`/r/${framework()}/${props.name}.md`} target="_blank">
        Markdown
      </a>
      <a class="chip-link" href={`/r/${framework()}/${props.name}.json`} target="_blank">
        Registry JSON
      </a>
    </>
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
            <SelectTrigger aria-label={c().name} class="control-row control-select">
              <span class="control-label">{c().name}</span>
              <SelectValue class="control-value" />
            </SelectTrigger>
            <SelectContent>
              <For each={c().options}>{(o) => <SelectItem value={o}>{o}</SelectItem>}</For>
            </SelectContent>
          </Select>
        )}
      </Show>
      <Show when={control().kind === "boolean"}>
        <label class="control-row control-switch">
          <span class="control-label">{control().name}</span>
          <Switch size="sm" checked={props.value} onCheckedChange={(v) => props.onChange(v)} />
        </label>
      </Show>
      <Show when={control().kind === "text"}>
        <label class="control-row control-text">
          <span class="control-label">{control().name}</span>
          <Input size="sm" value={props.value} onValueChange={(v) => props.onChange(v)} />
        </label>
      </Show>
    </div>
  )
}

function NotFound(props: { name: string }) {
  return (
    <article class="doc">
      <h1>Not found</h1>
      <p class="lede">
        There's no component called “{props.name}” yet. <a href="/components">See all components</a>.
      </p>
    </article>
  )
}

export { ComponentPage }
