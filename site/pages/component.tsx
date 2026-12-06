import { createMemo, createSignal, For, lazy, Loading, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { createStore } from "solid-js"
import { Dynamic } from "@solidjs/web"
import docsIndex from "virtual:sodium-docs"
import { installPrompt } from "@registry/agent-docs"
import { components, getItem, resolveDependencies, type Control, type RegistryItem } from "@registry/registry"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { AgentPanel } from "../lib/agent-panel"
import { actSteps } from "../lib/agent-cursor"
import { CodeBlock, TextBlock } from "../lib/code"
import { CopyButton, SparkIcon } from "../lib/copy"
import { playgrounds } from "../playgrounds"

type DocsData = {
  usage: { code: string; html: string } | null
  example: { code: string; html: string } | null
  files: { target: string; lang: string; code: string; html: string }[]
}

const exampleModules = import.meta.glob<{ Example: () => JSX.Element }>("../../registry/examples/*.tsx")
const examples = Object.fromEntries(
  Object.entries(exampleModules).map(([path, load]) => [
    path.split("/").pop()!.replace(".tsx", ""),
    lazy(() => load().then((m) => ({ default: m.Example }))),
  ]),
)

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
  const docs = createMemo(() => (docsIndex[props.item.name]() as Promise<{ default: DocsData }>).then((m) => m.default))
  const [install, setInstall] = createSignal<"prompt" | "manual">("prompt")
  const index = () => components.findIndex((c) => c.name === props.item.name)
  const prev = () => components[index() - 1]
  const next = () => components[index() + 1]
  const Example = () => examples[props.item.name]

  return (
    <article class="doc">
      <header class="doc-head" data-agent-hidden>
        <p class="eyebrow">
          <a href="/components">Components</a> <span aria-hidden="true">/</span> {props.item.category}
        </p>
        <h1>{props.item.title}</h1>
        <p class="lede">{props.item.description}</p>
        <div class="row doc-actions">
          <a class="chip-link" href={`/r/${props.item.name}.md`} target="_blank">
            Markdown
          </a>
          <a class="chip-link" href={`/r/${props.item.name}.json`} target="_blank">
            Registry JSON
          </a>
        </div>
      </header>

      <Show when={playgrounds[props.item.name]}>{(pg) => <PlaygroundView item={props.item} pg={pg()} />}</Show>

      <section id="installation" class="reveal" data-agent-hidden>
        <h2>Installation</h2>
        <div class="segmented" role="group" aria-label="Install with">
          <button aria-pressed={install() === "prompt" ? "true" : "false"} onClick={() => setInstall("prompt")}>
            Agent prompt
          </button>
          <button aria-pressed={install() === "manual" ? "true" : "false"} onClick={() => setInstall("manual")}>
            Manual
          </button>
        </div>
        <Show
          when={install() === "manual"}
          fallback={
            <>
              <p>Paste this into your coding agent. It installs the packages, writes the source files and wires up the theme.</p>
              <TextBlock text={installPrompt(props.item.name, siteUrl())} class="prompt-block" />
            </>
          }
        >
          <ol class="steps">
            <li>
              Install the packages.
              <TextBlock text="npm install solid-js@^2 @solidjs/web@^2 @ui-sdk/solid @ui-sdk/core" />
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
              Import <code>src/styles/sodium.css</code> once in your global stylesheet, and add{" "}
              <code>optimizeDeps: {"{ exclude: [\"@ui-sdk/core\"] }"}</code> to your Vite config.
            </li>
          </ol>
          <Loading fallback={<div class="skeleton" />}>
            <For each={docs().files}>{(file) => <CodeBlock title={file.target} html={file.html} code={file.code} class="source" />}</For>
          </Loading>
        </Show>
      </section>

      <Loading fallback={<div class="skeleton" />}>
        <Show when={docs().example}>
          {(example) => (
            <section id="example" class="reveal">
              <h2 data-agent-hidden>Example</h2>
              <div class="preview preview-example" data-agent-hidden data-spot>
                <Loading>
                  <Dynamic component={Example()} />
                </Loading>
              </div>
              <CodeBlock html={example().html} code={example().code} class="attached" />
            </section>
          )}
        </Show>

        <Show when={docs().usage}>
          {(usage) => (
            <section id="usage" class="reveal" data-agent-hidden>
              <h2>Usage</h2>
              <CodeBlock html={usage().html} code={usage().code} />
            </section>
          )}
        </Show>
      </Loading>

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
            Every part also takes its element's native props, and <code>class</code>, <code>style</code> and{" "}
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
              reads {agentInfo().reads.join(", ")}. It can call{" "}
              <For each={agentInfo().actions}>{(a, i) => <>{i() > 0 ? ", " : ""}<code>{a}</code></>}</For>. Changes go
              through the component's own API, so your <code>on…Change</code> callbacks run with{" "}
              <code>details.source === "agent"</code> and can cancel them.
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
            <a href={`/components/${p().name}`}>
              <span class="muted small">Previous</span>
              {p().title}
            </a>
          )}
        </Show>
        <Show when={next()}>
          {(n) => (
            <a href={`/components/${n().name}`} class="next">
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

  // Back to Preview whenever the page switches to another component.
  const [tab, setTab] = createSignal<"preview" | "code">(() => {
    void props.item.name
    return "preview" as const
  })
  const [running, setRunning] = createSignal(false)
  const runAgent = async () => {
    setTab("preview")
    setRunning(true)
    try {
      await actSteps(JSON.parse(props.pg.steps))
    } finally {
      setRunning(false)
    }
  }

  return (
    <section class="playground" aria-label={`${props.item.title} playground`}>
      <div class="frame">
        <div class="stage" data-spot>
          <div class="stage-tabs segmented" role="group" aria-label="Show" data-agent-hidden>
            <button aria-pressed={tab() === "preview" ? "true" : "false"} onClick={() => setTab("preview")}>
              Preview
            </button>
            <button aria-pressed={tab() === "code" ? "true" : "false"} onClick={() => setTab("code")}>
              Code
            </button>
          </div>
          <div class="stage-demo" hidden={tab() !== "preview"}>
            <Dynamic component={props.pg.Demo} v={values} />
          </div>
          <Show when={tab() === "code"}>
            <div class="stage-code" data-agent-hidden>
              <pre>{props.pg.snippet(values)}</pre>
            </div>
          </Show>
          <div class="stage-tools" data-agent-hidden>
            <button class={["round-btn", { busy: running() }]} onClick={runAgent} disabled={running()} aria-label="Watch an agent use it" title="Watch an agent use it">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M5 3.5v9l7.5-4.5z" fill="currentColor" />
              </svg>
            </button>
            <CopyButton class="round-btn" text={() => props.pg.snippet(values)} />
          </div>
        </div>
        <aside class="inspector" data-agent-hidden aria-label="Controls">
          <p class="inspector-title">{props.item.title}</p>
          <div class="inspector-controls">
            <For each={props.item.controls ?? []} fallback={<p class="muted small">Nothing to tune here.</p>}>
              {(control) => <ControlField control={control} value={values[control.name]} onChange={(v) => set(control.name, v)} />}
            </For>
          </div>
          <CopyButton
            class="inspector-cta"
            variant="primary"
            size="lg"
            label="Copy prompt"
            icon={<SparkIcon />}
            text={() => installPrompt(props.item.name, siteUrl())}
          />
        </aside>
      </div>
      <AgentPanel steps={props.pg.steps} />
    </section>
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
