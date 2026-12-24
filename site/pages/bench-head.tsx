import { Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { addCommand, itemId } from "../lib/add-command"
import { BasketButton } from "../lib/basket-button"
import { resourcesFor, type RegistryItem } from "../lib/catalog"
import { familyOf, isMotion } from "../lib/discovery"
import { framework } from "../lib/framework"
import { ArrowIcon } from "../lib/icons"
import { frameFor } from "../lib/library-pairs"
import { sourceHref } from "../lib/repository"
import { placeOf, shelfHref, shelfTitle } from "../lib/shelf"
import { TextBlock } from "../lib/text-block"
import "./bench-head.css"

const collections = {
  primitive: "Primitives",
  component: "Components",
  block: "Blocks",
  template: "Templates",
} as const

function BenchHead(props: { item: RegistryItem }) {
  const place = () => {
    const group = isMotion(props.item) ? "Motion" : collections[props.item.layer!]
    return placeOf({ group, type: group })
  }
  const id = () => itemId(props.item.name)
  return (
    <header class="doc-head bench-head" data-agent-hidden>
      <div class="bench-title">
        <p class="bench-kind">
          <a href={shelfHref(place())}>{shelfTitle(place())}</a>
          <Show when={props.item.layer !== "template" && !isMotion(props.item)}>
            <a href={`${shelfHref(place())}?group=${encodeURIComponent(familyOf(props.item))}`}>
              {familyOf(props.item)}
            </a>
          </Show>
          <Show when={props.item.viewport === "desktop"}>
            <span class="desktop-badge">Desktop</span>
          </Show>
        </p>
        <h1>{props.item.title}</h1>
        <p class="lede">{props.item.description}</p>
      </div>
      <div class="bench-take">
        <BasketButton
          id={id()}
          title={props.item.title}
          label
          from={() => document.querySelector(".bench-work .stage, .bench-work > *")}
        />
        <TextBlock text={addCommand([id()])} />
        <div class="component-sources">
          <Show when={frameFor.get(props.item.name)}>
            {(name) => (
              <a class="component-source-link" href={"/frames/" + name()}>
                Related film <ArrowIcon />
              </a>
            )}
          </Show>
          <Show
            when={props.item.layer === "primitive"}
            fallback={
              <a
                class="component-source-link"
                href={sourceHref(props.item.name, framework())}
                target="_blank"
                rel="noopener"
              >
                Source <ArrowIcon />
              </a>
            }
          >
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
          </Show>
        </div>
      </div>
    </header>
  )
}

export function BenchPage(props: { item: RegistryItem; controls?: JSX.Element; children?: JSX.Element }) {
  const primitive = () => props.item.layer === "primitive"
  const split = () => !props.item.showcase && props.item.viewport !== "desktop"
  return (
    <article
      data-viewport={props.item.viewport}
      data-layer={props.item.layer ?? undefined}
      data-agent-hidden={primitive() ? "" : undefined}
      class={[
        "doc",
        "component-doc",
        { "doc-block": !!props.item.showcase, "bench-split": split(), "primitive-doc": primitive() },
      ]}
    >
      <div class="bench-side">
        <BenchHead item={props.item} />
        {props.controls}
      </div>
      <div class="bench-work">{props.children}</div>
    </article>
  )
}
