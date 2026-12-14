import { Dynamic } from "@solidjs/web"
import { createMemo, createSignal, Errored, For, Loading, Show } from "solid-js"
import { recipeDocs, recipeHref, recipes, type Recipe } from "@registry/recipes"
import { VARIANTS } from "@registry/variants"
import { getItem, installPrompt, itemHref, previewHref, starterHref } from "../lib/catalog"
import { CodeBlock, LoadFallback } from "../lib/code"
import { useCollectionState } from "../lib/collection-state"
import { usePageCommands } from "../lib/commands"
import { CopyButton, SparkIcon } from "../lib/copy"
import { matchesCollection } from "../lib/discovery"
import { useApi, useSource } from "../lib/docs-cache"
import { previewDemos } from "../lib/examples"
import { framework, FrameworkSwitch } from "../lib/framework"
import { ArrowIcon, ArrowLeftIcon, ArrowRightIcon, ResetIcon } from "../lib/icons"
import { flipVisibleCollection } from "../lib/motion"
import { mountNearby } from "../lib/mount-nearby"
import { bookmarkCommand, SaveExample } from "../lib/saved-examples"
import { ExampleStarter } from "../lib/starter-download"
import { theme } from "../lib/theme"
import { tokenSystem, TokenSystemSwitch } from "../lib/token-system"
import { CollectionToolbar, EmptyResult, ShowcaseHead } from "./showcase-head"
import "./showcase.css"
import "./recipes.css"

const groups = ["All", ...new Set(recipes.map((entry) => entry.group))]

function RecipeDemo(props: { recipe: Recipe; deferred?: boolean }) {
  const [revision, setRevision] = createSignal(0)
  let stage: HTMLDivElement | undefined
  const { mounted, mount } = mountNearby(() => stage)
  return (
    <div class="recipe-demo" onFocusIn={mount}>
      <div class="recipe-stage" data-sodium-block ref={stage}>
        <Show when={!props.deferred || mounted()}>
          <For each={[revision()]}>
            {() => (
              <Errored fallback={(_, retry) => <LoadFallback failed retry={retry} />}>
                <Loading fallback={<div class="skeleton" data-preview-loading />}>
                  <Dynamic component={previewDemos[props.recipe.example]} />
                </Loading>
              </Errored>
            )}
          </For>
        </Show>
      </div>
      <div class="recipe-demo-actions" data-agent-hidden>
        <SaveExample id={props.recipe.example} />
        <button
          type="button"
          title="Reset"
          aria-label={"Reset " + props.recipe.title}
          onClick={() => setRevision((n) => n + 1)}
        >
          <ResetIcon />
        </button>
        <a
          href={previewHref(props.recipe.example, theme())}
          target="_blank"
          rel="noopener"
          title="Preview"
          aria-label={"Open preview for " + props.recipe.title}
        >
          <ArrowIcon />
        </a>
      </div>
    </div>
  )
}

export function Recipes() {
  let stage: HTMLDivElement | undefined
  const collection = useCollectionState({
    noun: "recipes",
    groups,
    onFilterChange: (mutate) => flipVisibleCollection(stage, mutate),
  })
  const { group, setGroup, query, setQuery, view } = collection
  const matching = createMemo(() =>
    recipes.filter((recipe) =>
      matchesCollection(
        [recipe.title, recipe.summary, recipe.group, ...recipe.parts, ...recipe.keywords].join(" "),
        query(),
      ),
    ),
  )
  const visible = createMemo(() => matching().filter((recipe) => group() === "All" || recipe.group === group()))
  return (
    <article class="showcase recipes-showcase">
      <ShowcaseHead title="Recipes" count={visible().length} />
      <CollectionToolbar
        state={collection}
        groups={groups}
        count={visible().length}
        total={recipes.length}
        label="Filter recipes by group"
      >
        <Show when={visible().length}>
          <a
            class="recipe-bundle"
            href={starterHref(
              visible().map((recipe) => recipe.example),
              framework(),
              tokenSystem(),
            )}
            aria-label={`Open ${visible().length} ${visible().length === 1 ? "example" : "examples"} in project starter`}
            title="Open filtered recipes in starter"
          >
            <span>Open in starter</span>
            <ArrowIcon />
          </a>
        </Show>
      </CollectionToolbar>
      <div class="recipe-grid" data-view={view()} ref={stage}>
        <For
          each={visible()}
          fallback={
            <EmptyResult
              query={query()}
              group={group()}
              noun="recipes"
              elsewhere={matching().length}
              showAll={() => setGroup("All")}
              clear={() => setQuery("")}
            />
          }
        >
          {(recipe) => (
            <section class="recipe-card" data-collection-key={recipe.slug}>
              <a class="recipe-cover" href={recipeHref(recipe)} data-agent-hidden>
                <h2 data-toc-skip>{recipe.title}</h2>
                <Show when={view() === "index"}>
                  <p>{recipe.summary}</p>
                </Show>
                <ArrowRightIcon />
              </a>
              <Show when={view() === "live"}>
                <RecipeDemo recipe={recipe} deferred />
              </Show>
            </section>
          )}
        </For>
      </div>
    </article>
  )
}

function RecipeSource(props: { recipe: Recipe }) {
  const base = () => props.recipe.example.split("/")[0]
  const variant = () => props.recipe.example.split("/")[1]
  const api = useApi(base)
  const source = useSource(() => api.data()?.sources[framework()].variants[variant()])
  return (
    <section class="recipe-source" data-agent-hidden>
      <div class="recipe-toolbar">
        <h2>Source</h2>
        <FrameworkSwitch />
        <TokenSystemSwitch />
      </div>
      <Show
        when={source.data()}
        fallback={
          <LoadFallback
            failed={api.failed() || source.failed()}
            retry={() => (api.failed() ? api.retry() : source.retry())}
          />
        }
      >
        {(data) => (
          <>
            <CodeBlock source={data()} />
            <div class="recipe-toolbar">
              <ExampleStarter id={props.recipe.example} />
              <CopyButton
                variant="outline"
                label="Copy install prompt"
                icon={<SparkIcon />}
                text={() =>
                  installPrompt(
                    base(),
                    location.origin,
                    framework(),
                    tokenSystem(),
                    data().dependencies,
                    VARIANTS[base()][variant()],
                  )
                }
              />
              <a href={recipeDocs(props.recipe)} target="_blank" rel="noopener">
                Markdown <ArrowIcon />
              </a>
            </div>
          </>
        )}
      </Show>
    </section>
  )
}

export function RecipePage(props: { recipe: Recipe }) {
  const next = () => recipes[(recipes.indexOf(props.recipe) + 1) % recipes.length]
  usePageCommands(() => [bookmarkCommand(props.recipe.example)])
  return (
    <article class="showcase recipe-page">
      <header class="recipe-header" data-agent-hidden>
        <a href="/recipes">
          <ArrowLeftIcon /> Recipes
        </a>
        <h1>{props.recipe.title}</h1>
      </header>
      <div class="recipe-workspace">
        <div class="recipe-example">
          <RecipeDemo recipe={props.recipe} />
          <p class="recipe-try" data-agent-hidden>
            <strong>Try it</strong> {props.recipe.tryIt}
          </p>
        </div>
        <div class="recipe-notes" data-agent-hidden>
          <For each={props.recipe.steps}>
            {([title, body], index) => (
              <section id={"step-" + (index() + 1)}>
                <span aria-hidden="true">{String(index() + 1).padStart(2, "0")}</span>
                <h2>{title}</h2>
                <p>{body}</p>
              </section>
            )}
          </For>
          <nav class="recipe-parts" aria-label="Built with">
            <For each={props.recipe.parts}>
              {(name) => (
                <a href={itemHref(getItem(name)!)}>
                  {getItem(name)!.title}
                  <ArrowIcon />
                </a>
              )}
            </For>
          </nav>
        </div>
      </div>
      <RecipeSource recipe={props.recipe} />
      <nav class="recipe-next" aria-label="More recipes" data-agent-hidden>
        <a href="/recipes">
          <ArrowLeftIcon /> All recipes
        </a>
        <a href={recipeHref(next())}>
          {next().title}
          <ArrowRightIcon />
        </a>
      </nav>
    </article>
  )
}
