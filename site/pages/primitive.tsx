import { createMemo, createSignal, Errored, For, lazy, Loading, Show } from "solid-js"
import { Button } from "@/components/ui/button"
import { groups } from "@registry/groups"
import { primitiveNote } from "@registry/primitive-notes"
import { recipeHref, recipesFor } from "@registry/recipes"
import { installPrompt, partsOf, resourcesFor, usedBy, type RegistryItem } from "../lib/catalog"
import { LoadFallback, SourceFile } from "../lib/code"
import { usePageCommands } from "../lib/commands"
import { CopyButton, SparkIcon } from "../lib/copy"
import { isMotion } from "../lib/discovery"
import { useApi } from "../lib/docs-cache"
import { framework, FrameworkSwitch } from "../lib/framework"
import { ArrowIcon } from "../lib/icons"
import { notify, notifyCopy } from "../lib/notify"
import { tokenSystem } from "../lib/token-system"
import { BenchHead } from "./bench-head"
import { ItemLinks } from "./item-links"
import "./component-docs.css"
import "./primitive.css"

const PrimitiveDemo = lazy(() => import("./primitive-demo"))
const MotionStage = lazy(() => import("./motion-stage"))

type Tab = "Usage" | "Source" | "CSS"
const tabOf = (target: string): Tab => (target.endsWith(".css") ? "CSS" : "Source")

export default function PrimitivePage(props: { item: RegistryItem }) {
  const [tab, setTab] = createSignal<Tab>("Usage")
  const api = useApi(() => props.item.name)
  const file = createMemo(() => {
    const docs = api.data()?.sources[framework()]
    if (!docs?.example) return
    return docs.files.find(({ target }) => tabOf(target) === tab()) ?? { target: "example.ts", load: docs.example }
  })
  const tabs = createMemo<Tab[]>(() => [
    "Usage",
    "Source",
    ...((api.data()?.sources[framework()].files ?? []).some(({ target }) => target.endsWith(".css"))
      ? ["CSS" as const]
      : []),
  ])
  const buildsOn = createMemo(() => partsOf(props.item.name))
  const consumers = createMemo(() => usedBy(props.item.name))
  const recipes = createMemo(() => recipesFor(props.item.name))
  const prompt = () => installPrompt(props.item.name, location.origin, framework(), tokenSystem())
  usePageCommands(() => [
    {
      id: "copy-prompt",
      label: `Copy install prompt for ${props.item.title}`,
      detail: "Paste into your coding agent",
      key: "p",
      keywords: ["copy", "prompt", "agent", "install"],
      run: () => notifyCopy(prompt(), `Copied install prompt for ${props.item.title}`),
    },
  ])
  const download = async () => {
    const name = props.item.name
    const library = framework()
    const tokens = tokenSystem()
    try {
      const { downloadPrimitive } = await import("../lib/primitive-download")
      await downloadPrimitive(name, library, tokens)
    } catch (error) {
      notify("Couldn’t download the primitive", {
        error: true,
        description: error instanceof Error ? error.message : "Check your connection and try again.",
      })
    }
  }
  return (
    <article class="doc component-doc bench-split primitive-doc" data-layer="primitive" data-agent-hidden>
      <div class="bench-side">
        <BenchHead item={props.item}>
          <a
            class="component-source-link"
            href={resourcesFor(props.item, framework()).docs!}
            target="_blank"
            rel="noopener"
          >
            Markdown <ArrowIcon />
          </a>
          <a
            class="component-source-link"
            href={`/r/${framework()}/${props.item.name}.json`}
            target="_blank"
            rel="noopener"
          >
            JSON <ArrowIcon />
          </a>
        </BenchHead>
      </div>
      <div class="bench-work">
        <Show when={isMotion(props.item)}>
          <div class="primitive-stage">
            <Errored fallback={(_, retry) => <LoadFallback failed retry={retry} />}>
              <Loading fallback={<div class="motion-stage" aria-busy="true" />}>
                <MotionStage name={props.item.name} title={props.item.title} />
              </Loading>
            </Errored>
          </div>
        </Show>
        <Show when={groups.primitive.Controls.includes(props.item.name)}>
          <div class="primitive-stage">
            <Errored fallback={(_, retry) => <LoadFallback failed retry={retry} />}>
              <Loading fallback={<div class="primitive-demo" aria-busy="true" />}>
                <PrimitiveDemo name={props.item.name} title={props.item.title} />
              </Loading>
            </Errored>
          </div>
        </Show>
        <section class="primitive-code" aria-label={props.item.title + " code"}>
          <div class="primitive-tools">
            <div class="segmented" role="group" aria-label="Code example">
              <For each={tabs()}>
                {(name) => (
                  <button type="button" aria-pressed={tab() === name ? "true" : "false"} onClick={() => setTab(name)}>
                    {name}
                  </button>
                )}
              </For>
            </div>
            <FrameworkSwitch />
            <div class="primitive-take">
              <Button size="sm" variant="ghost" onClick={download}>
                Download ZIP
              </Button>
              <CopyButton label="Copy prompt" variant="outline" icon={<SparkIcon />} text={prompt} />
            </div>
          </div>
          <Show when={file()} fallback={<LoadFallback failed={api.failed()} retry={api.retry} />}>
            {(entry) => <SourceFile file={entry()} />}
          </Show>
          <Show when={tab() === "Usage" && primitiveNote(props.item.name)}>{(note) => <p>{note()}</p>}</Show>
        </section>
        <Show when={buildsOn().length || consumers().length || recipes().length}>
          <dl class="item-relations">
            <ItemLinks label="Built from" items={buildsOn()} />
            <ItemLinks label="Used by" items={consumers()} />
            <Show when={recipes().length}>
              <div class="item-relation">
                <dt>Recipes</dt>
                <dd>
                  <For each={recipes()}>{(recipe) => <a href={recipeHref(recipe)}>{recipe.title}</a>}</For>
                </dd>
              </div>
            </Show>
          </dl>
        </Show>
      </div>
    </article>
  )
}
