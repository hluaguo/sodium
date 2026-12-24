import { Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { addCommand, itemId } from "../lib/add-command"
import { BasketButton } from "../lib/basket-button"
import type { RegistryItem } from "../lib/catalog"
import { familyOf, isMotion } from "../lib/discovery"
import { ArrowIcon } from "../lib/icons"
import { frameFor } from "../lib/library-pairs"
import { placeOf, shelfHref, shelfTitle } from "../lib/shelf"
import { TextBlock } from "../lib/text-block"
import "./bench-head.css"

const collections = {
  primitive: "Primitives",
  component: "Components",
  block: "Blocks",
  template: "Templates",
} as const

export function BenchHead(props: { item: RegistryItem; children?: JSX.Element }) {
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
          {props.children}
        </div>
      </div>
    </header>
  )
}
