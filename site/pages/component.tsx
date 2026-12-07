import { createEffect, createMemo, createSignal, For, Loading, Show } from "solid-js"
import { createStore } from "solid-js"
import { Dynamic } from "@solidjs/web"
import { installPrompt } from "@registry/agent-docs"
import { components, FRAMEWORK_INFO, getItem, resolveDependencies, type Control, type RegistryItem } from "@registry/registry"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/solid/collapsible"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { AgentPanel } from "../lib/agent-panel"
import { actSteps } from "../lib/agent-cursor"
import { CodeBlock, TextBlock } from "../lib/code"
import { CopyButton, SparkIcon } from "../lib/copy"
import { getCachedDocs, getCachedExample, loadDocs, loadExample, type DocsData, type ExampleComponent } from "../lib/docs-cache"
import { framework, FrameworkSwitch } from "../lib/framework"
import { useSegmentedIndicator } from "../lib/motion"
import { playgrounds } from "../playgrounds"

const siteUrl = () => location.origin

function ComponentPage(props: { name: string }) {
  const item = createMemo(() => getItem(props.name))

  return (
    <Show when={item()} fallback={<NotFound name={props.name} />}>
      {(it) => <ComponentDocs item={it()} />}
    </Show>
  )
}

function ComponentDocs(props: { item: RegistryItem }) {
  const [all, setAll] = createSignal<DocsData | null>(null)
  const [Example, setExample] = createSignal<ExampleComponent | null>(null)
  const docs = () => all()?.[framework()] ?? null
  const [install, setInstall] = createSignal<"prompt" | "manual">("prompt")
  let installGroup: HTMLDivElement | undefined
  let installIndicator: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => installGroup,
    () => installIndicator,
    () => install(),
  )
  const index = () => components.findIndex((c) => c.name === props.item.name)
  const prev = () => components[index() - 1]
  const next = () => components[index() + 1]

  // Load highlighted docs and example without holding back the navigation commit.
  createEffect(
    () => props.item.name,
    (name) => {
      let stale = false
      const cachedDocs = getCachedDocs(name)
      const cachedExample = getCachedExample(name)
      setAll(cachedDocs ?? null)
      setExample(() => cachedExample ?? null)
      if (!cachedDocs) {
        void loadDocs(name).then((data) => {
          if (!stale) setAll(data)
        })
      }
      if (!cachedExample) {
        void loadExample(name).then((comp) => {
          if (!stale) setExample(() => comp)
        })
      }
      return () => {
        stale = true
      }
    },
  )

  return (
    <article class={["doc", { "doc-block": !!props.item.block }]}>
      <header class="doc-head" data-agent-hidden>
        <p class="eyebrow">
          <a href={props.item.block ? "/blocks" : "/components"}>{props.item.block ? "Blocks" : "Components"}</a> <span aria-hidden="true">/</span> {props.item.block?.group ?? props.item.category}
        </p>
        <h1 data-vt-title={`/${props.item.block ? "blocks" : "components"}/${props.item.name}`}>{props.item.title}</h1>
        <p class="lede">{props.item.description}</p>
        <Show when={!playgrounds[props.item.name]}>
          <div class="row doc-actions">
            <FrameworkSwitch />
            <RegistryLinks name={props.item.name} />
          </div>
        </Show>
      </header>

      <Show when={playgrounds[props.item.name]}>{(pg) => <PlaygroundView item={props.item} pg={pg()} />}</Show>
      <Show when={props.item.block}>
        {(block) => (
          <section aria-label="Block features" class="free-block-features" data-agent-hidden>
            <h2>Included</h2>
            <ul><For each={block().features}>{(feature) => <li>{feature}</li>}</For></ul>
          </section>
        )}
      </Show>

      <section id="installation" class="reveal" data-agent-hidden>
        <h2>Installation</h2>
        <div ref={installGroup} class="segmented" role="group" aria-label="Install with">
          <span class="nav-indicator segmented-indicator" ref={installIndicator} aria-hidden="true" />
          <button type="button" aria-pressed={install() === "prompt" ? "true" : "false"} onClick={() => setInstall("prompt")}>
            Agent prompt
          </button>
          <button type="button" aria-pressed={install() === "manual" ? "true" : "false"} onClick={() => setInstall("manual")}>
            Manual
          </button>
        </div>
        <Show
          when={install() === "manual"}
          fallback={
            <>
              <p>
                Paste this into your coding agent in a {FRAMEWORK_INFO[framework()].label} project. It installs the packages,
                writes the source files and wires up the theme.
              </p>
              <TextBlock text={installPrompt(props.item.name, siteUrl(), framework())} class="prompt-block" />
            </>
          }
        >
          <ol class="steps">
            <li>
              Install the packages.
              <TextBlock text={`npm install ${FRAMEWORK_INFO[framework()].packages.join(" ")}`} />
            </li>
            <li>
              Copy the files below into your project
              {resolveDependencies(props.item.name).length > 1
                ? `, along with ${resolveDependencies(props.item.name)
                    .slice(0, -1)
                    .map((d) => d.title)
                    .join(" and ")}`
                : ""}
              .
            </li>
            <li>
              Import <code>src/styles/sodium.css</code> once in your global stylesheet. With Vite, also add{" "}
              <code>optimizeDeps: {"{ exclude: [\"@ui-sdk/core\"] }"}</code> to your config.
            </li>
          </ol>
          <Show when={docs()} fallback={<div class="skeleton" />}>
            {(d) => <For each={d().files}>{(file) => <CodeBlock title={file.target} html={file.html} code={file.code} class="source" />}</For>}
          </Show>
        </Show>
      </section>

      <Show when={Example()} fallback={<div class="skeleton" />}>
        {(Ex) => (
          <section id="example" class="reveal">
            <h2 data-agent-hidden>Example</h2>
            <div class="preview preview-example" data-sodium-block={props.item.block ? "" : undefined} data-agent-hidden>
              <Dynamic component={Ex()} />
            </div>
            <Show when={docs()?.example}>
              {(example) => <CodeBlock html={example().html} code={example().code} class="attached" />}
            </Show>
          </section>
        )}
      </Show>

      <Show when={docs()?.usage}>
        {(usage) => (
          <section id="usage" class="reveal" data-agent-hidden>
            <h2>Usage</h2>
            <CodeBlock html={usage().html} code={usage().code} />
          </section>
        )}
      </Show>

      <Show when={props.item.props?.length}>
        <section id="props" class="reveal" data-agent-hidden>
          <h2>Props</h2>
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
          <p class="muted small">
            Every part also takes its element's native props, and <code>{framework() === "react" ? "className" : "class"}</code>, <code>style</code> and{" "}
            <code>children</code> as values or functions of the part's state.
          </p>
        </section>
      </Show>

      <Show when={props.item.attributes?.length}>
        <section id="styling" class="reveal" data-agent-hidden>
          <h2>Styling</h2>
          <p>
            Styles live in <code>@layer sodium</code> and key off <code>data-slot</code> and state attributes, so any CSS
            you write outside a layer wins without <code>!important</code>.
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
          <section id="agents" class="reveal" data-agent-hidden>
            <h2>Agents</h2>
            <p>
              Through the ui-sdk agent bridge, an agent finds this {props.item.title.toLowerCase()} by its label and
              reads {agentInfo().reads.join(", ")}.{" "}
              <Show when={agentInfo().actions.length} fallback="It is read-only to agents.">
                It can call{" "}
                <For each={agentInfo().actions}>{(a, i) => <>{i() > 0 ? ", " : ""}<code>{a}</code></>}</For>. Changes go
                through the component's own API, so your <code>on…Change</code> callbacks run with{" "}
                <code>details.source === "agent"</code> and can cancel them.
              </Show>
            </p>
            <Show when={agentInfo().note}>
              <p class="note">{agentInfo().note}</p>
            </Show>
          </section>
        )}
      </Show>

      <Show when={props.item.keyboard?.length}>
        <section id="keyboard" class="reveal" data-agent-hidden>
          <h2>Keyboard</h2>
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

      <nav class="pager reveal" aria-label="Components" data-agent-hidden>
        <Show when={prev()} fallback={<span />}>
          {(p) => (
            <a href={`/${p().block ? "blocks" : "components"}/${p().name}`}>
              <span class="muted small">Previous</span>
              {p().title}
            </a>
          )}
        </Show>
        <Show when={next()}>
          {(n) => (
            <a href={`/${n().block ? "blocks" : "components"}/${n().name}`} class="next">
              <span class="muted small">Next</span>
              {n().title}
            </a>
          )}
        </Show>
      </nav>
    </article>
  )
}

function PlaygroundView(props: { item: RegistryItem; pg: (typeof playgrounds)[string] }) {
  // Derived store: seeded from the item's control defaults, then written by the controls.
  const [values, setValues] = createStore<Record<string, any>>((draft: Record<string, any>) => {
    for (const control of props.item.controls ?? []) draft[control.name] = control.default
  }, {})
  const set = (name: string, value: unknown) =>
    setValues((draft) => {
      draft[name] = value
    })

  const snippet = () => props.pg.snippet(values, framework())
  const [expanded, setExpanded] = createSignal(() => {
    void props.item.name
    return false
  })
  const snippetId = () => `playground-code-${props.item.name}`
  const [running, setRunning] = createSignal(false)
  const [revision, setRevision] = createSignal(0)
  let currentRun: AbortController | undefined
  let demo: HTMLDivElement | undefined
  createEffect(() => props.item.name, () => () => currentRun?.abort())
  const runAgent = async () => {
    const run = new AbortController()
    currentRun = run
    setRunning(true)
    try {
      await actSteps(JSON.parse(props.pg.steps), run.signal, demo)
    } catch (error) {
      if (!run.signal.aborted) throw error
    } finally {
      if (currentRun === run) {
        currentRun = undefined
        setRunning(false)
      }
    }
  }

  return (
    <section class="playground" aria-label={`${props.item.title} playground`}>
      <div class={["frame", { "frame-block": !!props.item.block }]}>
        <div class="stage">
          <div class="stage-demo" data-sodium-block={props.item.block ? "" : undefined} ref={demo}>
            <For each={[revision()]}>
              {() => <Loading fallback={<div class="skeleton" />}><Dynamic component={props.pg.Demo} v={values} /></Loading>}
            </For>
          </div>
          <div class="stage-tools" data-agent-hidden>
            <Show when={props.item.block}>
              <button type="button" class="round-btn" aria-label="Reset demo" title="Reset demo" onClick={() => {
                currentRun?.abort()
                currentRun = undefined
                setRunning(false)
                setRevision(n => n + 1)
              }}>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M3 7a5 5 0 1 1 .7 4M3 3v4h4" />
                </svg>
              </button>
            </Show>
            <button class={["round-btn", { busy: running() }]} onClick={runAgent} disabled={running()} aria-label="Watch an agent use it" title="Watch an agent use it">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M5 3.5v9l7.5-4.5z" fill="currentColor" />
              </svg>
            </button>
          </div>
        </div>
        <Show when={!props.item.block || props.item.controls?.length}>
        <aside class="inspector" data-agent-hidden aria-label="Controls">
          <p class="inspector-title">Controls</p>
          <div class="inspector-controls">
            <For each={props.item.controls ?? []} fallback={<p class="muted small">Nothing to tune here.</p>}>
              {(control) => <ControlField control={control} value={values[control.name]} onChange={(v) => set(control.name, v)} />}
            </For>
          </div>
        </aside>
        </Show>
      </div>
      <Collapsible open={expanded()} onOpenChange={setExpanded} class="playground-code" aria-label="Code and installation" data-agent-hidden>
        <header class="playground-code-toolbar">
          <div class="playground-code-selector">
            <CollapsibleTrigger class="playground-code-toggle">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m6 4 4 4-4 4" />
              </svg>
              Code
            </CollapsibleTrigger>
            <FrameworkSwitch />
          </div>
          <div class="playground-code-actions">
            <CopyButton label="Copy code" variant="outline" text={snippet} />
            <CopyButton
              label="Copy prompt"
              variant="primary"
              icon={<SparkIcon />}
              text={() => installPrompt(props.item.name, siteUrl(), framework())}
            />
          </div>
        </header>
        <CollapsiblePanel class="playground-snippet-panel">
          <pre id={snippetId()} class="playground-snippet" tabindex={0}><code>{snippet()}</code></pre>
        </CollapsiblePanel>
        <footer class="playground-code-links">
          <RegistryLinks name={props.item.name} />
          <a class="playground-install-link" href="#installation">Installation instructions <span aria-hidden="true">↘</span></a>
        </footer>
      </Collapsible>
      <AgentPanel steps={props.pg.steps} previewKey={`${props.item.name}:${revision()}`} scope={() => demo} />
    </section>
  )
}

/** Downloads and Markdown follow the code selection, not the live demo. */
function RegistryLinks(props: { name: string }) {
  return (
    <>
      <a class="chip-link" href={`/r/${framework()}/${props.name}.md`} target="_blank">Markdown</a>
      <a class="chip-link" href={`/r/${framework()}/${props.name}.json`} target="_blank">Registry JSON</a>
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
