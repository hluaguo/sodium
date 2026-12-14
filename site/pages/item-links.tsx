import { createSignal, For, Show } from "solid-js"
import { itemHref, type RegistryItem } from "../lib/catalog.ts"
import { prefetchComponent } from "../lib/prefetch"
import "./item-links.css"

const SHOWN = 6

function ItemLink(props: { item: RegistryItem }) {
  const prefetch = () => {
    if (props.item.layer !== "primitive") prefetchComponent(props.item.name)
  }
  return (
    <a href={itemHref(props.item)} onPointerEnter={prefetch} onFocus={prefetch}>
      {props.item.title}
    </a>
  )
}

export function ItemLinks(props: { label: string; items: RegistryItem[] }) {
  const [open, setOpen] = createSignal(false)
  const hidden = () => props.items.length - SHOWN
  return (
    <Show when={props.items.length}>
      <div class="item-relation">
        <dt>{props.label}</dt>
        <dd>
          <For each={props.items.slice(0, SHOWN)}>{(item) => <ItemLink item={item} />}</For>
          <Show when={hidden() > 0}>
            <button
              type="button"
              class="item-more"
              aria-expanded={open() ? "true" : "false"}
              onClick={() => setOpen((value) => !value)}
            >
              {open() ? "Show less" : `+${hidden()} more`}
            </button>
          </Show>
          <Show when={open()}>
            <span class="item-extra-links">
              <For each={props.items.slice(SHOWN)}>{(item) => <ItemLink item={item} />}</For>
            </span>
          </Show>
        </dd>
      </div>
    </Show>
  )
}
