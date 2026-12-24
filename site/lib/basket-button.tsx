import { Show } from "solid-js"
import { inBasket, toggleBasket } from "./basket"
import { BasketIcon } from "./icons"
import "./basket.css"

export function BasketButton(props: { id: string; title: string; label?: boolean; from?: () => Element | null }) {
  const added = () => inBasket(props.id)
  return (
    <button
      type="button"
      class={["basket-button", { "basket-button-label": !!props.label }]}
      data-agent-hidden
      aria-label={props.label ? undefined : `Add ${props.title} to basket`}
      aria-pressed={added() ? "true" : "false"}
      title={props.label ? undefined : added() ? "Remove from basket" : "Add to basket"}
      onClick={(event) => toggleBasket(props.id, props.from?.() ?? event.currentTarget)}
    >
      <BasketIcon filled={added()} />
      <Show when={props.label}>
        <span>{added() ? "In your basket" : "Add to basket"}</span>
      </Show>
    </button>
  )
}
