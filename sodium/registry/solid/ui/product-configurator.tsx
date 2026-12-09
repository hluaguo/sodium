import type { JSX } from "@solidjs/web"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/solid/primitive"
import { createMemo, For, Show } from "solid-js"
import { AnimatedNumber } from "./animated-number"
import { buttonAttrs } from "./button"
import { StatusGlyph, type GlyphStatus } from "./status-glyph"
import {
  choiceKey,
  currencyParts,
  formatPrice,
  hasCents,
  previewState,
  productConfiguratorPrimitive,
  unavailableReason,
  type ProductActionDetails,
  type ProductAddOn,
  type ProductChoice,
  type ProductConfiguration,
  type ProductConfiguratorReason,
  type ProductOption,
  type ProductPreviewState,
  type ProductQuote,
  type ProductQuoteLine,
  type ProductVolumeDiscount,
} from "@/lib/sodium-product-configurator"
import "./product-configurator.css"

export type {
  ProductActionDetails,
  ProductAddOn,
  ProductChoice,
  ProductConfiguration,
  ProductConfiguratorReason,
  ProductOption,
  ProductPreviewState,
  ProductQuote,
  ProductQuoteLine,
  ProductVolumeDiscount,
}

const { Root, Stage, OptionGroup, Choice, AddOn, Decrement, Increment, Submit } = createParts(
  productConfiguratorPrimitive,
  {
    root: "section",
    stage: "div",
    optionGroup: "div",
    choice: "button",
    addOn: "button",
    decrement: "button",
    increment: "button",
    submit: "button",
  },
)

export type ProductConfiguratorProps = {
  /** Product name: the heading and the accessible name. */
  name: string
  description?: string
  /** Accessible name when it should differ from `name`. */
  label?: string
  /** Unit price before option and add-on adjustments. */
  basePrice: number
  currency?: string
  locale?: string
  options: ProductOption[]
  addOns?: ProductAddOn[]
  /** Quantity breaks, like `{ minQuantity: 3, percent: 10 }`. */
  discounts?: ProductVolumeDiscount[]
  /** Highest quantity per order. Stock of the selected choices lowers it. Defaults to 10. */
  maxQuantity?: number
  /**
   * Draws the configured product. It runs once with reactive state: read it
   * inside JSX or functions. Animate pieces with `data-sd-piece` and hide them with `data-off`.
   */
  preview: (state: ProductPreviewState) => JSX.Element
  value?: ProductConfiguration
  defaultValue?: Partial<ProductConfiguration>
  onValueChange?: (value: ProductConfiguration, details: ChangeDetails<ProductConfiguratorReason>) => void
  /** Delivery promise shown beside the action, like `"Ships in 2–3 weeks"`. */
  delivery?: string
  actionLabel?: string
  /** Progress text while a returned Promise is pending. */
  actionPendingLabel?: string
  /** Confirmation shown after the action succeeds. */
  actionDoneLabel?: string
  /** Runs the primary action. Return a Promise to show progress; resolve a string to replace the confirmation. */
  onAction?: (quote: ProductQuote, details: ProductActionDetails) => unknown
}

function Minus() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <path d="M3.5 8h9" />
    </svg>
  )
}
function Plus() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <path d="M3.5 8h9M8 3.5v9" />
    </svg>
  )
}

/**
 * Configure a product before buying it: pick a finish, size and options,
 * add extras and a quantity, and watch the preview and price follow. Choices
 * that don't fit the rest are disabled with a reason.
 */
export function ProductConfigurator(props: ProductConfiguratorProps) {
  const currency = () => props.currency ?? "USD"
  const money = createMemo(() => currencyParts(currency(), props.locale))
  const price = (amount: number, signed = false) => formatPrice(amount, currency(), props.locale, signed)
  return (
    <Root
      data-sodium-block=""
      role="group"
      aria-label={props.label ?? props.name}
      basePrice={props.basePrice}
      options={props.options}
      addOns={props.addOns}
      discounts={props.discounts}
      maxQuantity={props.maxQuantity}
      value={props.value}
      defaultValue={props.defaultValue}
      onValueChange={props.onValueChange}
      onAction={props.onAction}
    >
      {(state) => {
        const fraction = () => (hasCents(state.quote.unitPrice, state.quote.total) ? money().fractionDigits : 0)
        const lines = () => state.quote.lines.filter((line) => line.kind !== "base")
        const status = (): GlyphStatus | null =>
          state.status === "pending"
            ? "running"
            : state.status === "done"
              ? "complete"
              : state.status === "error"
                ? "error"
                : null
        const statusText = () =>
          state.status === "done"
            ? state.message || props.actionDoneLabel || "Added to cart"
            : state.status === "error"
              ? state.message || "Something went wrong. Try again."
              : state.status === "pending"
                ? (props.actionPendingLabel ?? "Adding…")
                : state.notice
        const preview = createMemo(() => previewState(props.options, state.value))
        // Reactive getters: the render runs once and its JSX follows each change.
        const previewProps: ProductPreviewState = {
          get selections() {
            return preview().selections
          },
          get choices() {
            return preview().choices
          },
          get addOns() {
            return preview().addOns
          },
          get quantity() {
            return preview().quantity
          },
        }
        return (
          <div data-sd-configurator-body="">
            <Stage data-sd-configurator-stage="">
              <div data-sd-configurator-art="">{props.preview(previewProps)}</div>
            </Stage>
            <div data-sd-configurator-panel="">
              <header data-sd-configurator-head="">
                <div data-sd-configurator-title="">
                  <strong>{props.name}</strong>
                  <Show when={props.description}>
                    <p>{props.description}</p>
                  </Show>
                </div>
                <span data-sd-configurator-unit="">
                  <AnimatedNumber
                    value={state.quote.unitPrice}
                    label="Unit price"
                    prefix={money().prefix}
                    suffix={money().suffix}
                    fractionDigits={fraction()}
                    locale={props.locale}
                  />
                </span>
              </header>

              <For each={props.options}>
                {(option) => {
                  const selected = () =>
                    option.choices.find((choice) => choice.value === state.value.selections[option.id])
                  return (
                    <div data-sd-configurator-option="" data-display={option.display ?? "text"}>
                      <div data-sd-configurator-option-head="">
                        <span>{option.label}</span>
                        <span data-sd-configurator-current="">
                          {selected()?.label}
                          <Show when={selected()?.price}>{(delta) => <small>{price(delta(), true)}</small>}</Show>
                        </span>
                      </div>
                      <OptionGroup
                        option={option.id}
                        aria-label={option.label}
                        data-sd-configurator-choices=""
                        data-display={option.display ?? "text"}
                      >
                        <For each={option.choices}>
                          {(choice) => {
                            const reason = () =>
                              unavailableReason(
                                choice,
                                { ...state.value.selections, [option.id]: choice.value },
                                props.options,
                              )
                            return (
                              <Choice
                                value={choiceKey(option.id, choice.value)}
                                data-sd-configurator-choice=""
                                aria-label={[
                                  choice.label,
                                  choice.price ? price(choice.price, true) : "",
                                  reason() ?? "",
                                ]
                                  .filter(Boolean)
                                  .join(", ")}
                                title={reason() ?? undefined}
                              >
                                <Show
                                  when={(option.display ?? "text") === "swatch"}
                                  fallback={
                                    <>
                                      <span data-sd-configurator-pill="" aria-hidden="true" />
                                      <span data-sd-configurator-choice-label="">{choice.label}</span>
                                      <Show when={choice.price}>
                                        {(delta) => <small>{price(delta(), true)}</small>}
                                      </Show>
                                    </>
                                  }
                                >
                                  <span data-sd-configurator-ring="" aria-hidden="true" />
                                  <span
                                    data-sd-configurator-swatch=""
                                    aria-hidden="true"
                                    style={{ "--sd-swatch": choice.swatch ?? "var(--sd-muted)" }}
                                  />
                                </Show>
                              </Choice>
                            )
                          }}
                        </For>
                      </OptionGroup>
                      <Show when={option.choices.some((choice) => choice.detail)}>
                        <p data-sd-configurator-detail="">{selected()?.detail ?? ""}</p>
                      </Show>
                    </div>
                  )
                }}
              </For>

              <Show when={props.addOns?.length}>
                <div data-sd-configurator-option="">
                  <div data-sd-configurator-option-head="">
                    <span>Add-ons</span>
                  </div>
                  <div data-sd-configurator-addons="" role="group" aria-label="Add-ons">
                    <For each={props.addOns}>
                      {(addOn) => (
                        <AddOn
                          value={addOn.id}
                          data-sd-configurator-addon=""
                          aria-label={`${addOn.label}, ${price(addOn.price, true)}`}
                        >
                          <svg
                            data-sd-configurator-box=""
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.5"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            aria-hidden="true"
                          >
                            <rect x="2.75" y="2.75" width="10.5" height="10.5" rx="3" />
                            <path data-sd-configurator-tick="" d="m5.5 8.25 1.75 1.75 3.25-3.75" />
                          </svg>
                          <span data-sd-configurator-addon-text="">
                            <span>{addOn.label}</span>
                            <Show when={addOn.detail}>
                              <small>{addOn.detail}</small>
                            </Show>
                          </span>
                          <span data-sd-configurator-addon-price="">{price(addOn.price, true)}</span>
                        </AddOn>
                      )}
                    </For>
                  </div>
                </div>
              </Show>

              <div data-sd-configurator-quantity="">
                <div data-sd-configurator-option-head="">
                  <span>Quantity</span>
                  <Show
                    when={state.quote.lowStock}
                    fallback={
                      <Show when={state.quote.nextDiscount}>
                        {(next) => (
                          <small data-sd-configurator-hint="">
                            {next().percent}% off {next().minQuantity} or more
                          </small>
                        )}
                      </Show>
                    }
                  >
                    {(low) => (
                      <small data-sd-configurator-hint="" data-tone="warning">
                        Only {low().stock} left in {low().choice}
                      </small>
                    )}
                  </Show>
                </div>
                <div data-sd-configurator-stepper="">
                  <Decrement aria-label="Decrease quantity" data-sd-configurator-step="">
                    <Minus />
                  </Decrement>
                  <AnimatedNumber value={state.value.quantity} label="Quantity" />
                  <Increment aria-label="Increase quantity" data-sd-configurator-step="">
                    <Plus />
                  </Increment>
                </div>
              </div>
            </div>
            <div data-sd-configurator-summary="">
              <dl
                data-sd-configurator-lines=""
                style={{
                  "--sd-quote-rows":
                    2 + props.options.length + (props.addOns?.length ?? 0) + (props.discounts?.length ? 1 : 0),
                }}
              >
                <div>
                  <dt>{props.name}</dt>
                  <dd>{price(props.basePrice)}</dd>
                </div>
                <For each={lines()}>
                  {(line) => (
                    <div data-kind={line.kind}>
                      <dt>{line.label}</dt>
                      <dd>{price(line.amount, line.kind !== "discount")}</dd>
                    </div>
                  )}
                </For>
                <Show when={state.quote.quantity > 1}>
                  <div>
                    <dt>Quantity</dt>
                    <dd>× {state.quote.quantity}</dd>
                  </div>
                </Show>
              </dl>
              <div data-sd-configurator-total="">
                <span>Total</span>
                <AnimatedNumber
                  value={state.quote.total}
                  label="Total"
                  prefix={money().prefix}
                  suffix={money().suffix}
                  fractionDigits={fraction()}
                  locale={props.locale}
                />
              </div>
              <Submit {...buttonAttrs("primary", "lg")} data-sd-configurator-submit="">
                {props.actionLabel ?? "Add to cart"}
              </Submit>
              <div data-sd-configurator-foot="">
                <span
                  data-sd-configurator-status=""
                  role="status"
                  data-state={state.status === "idle" ? (state.notice ? "notice" : undefined) : state.status}
                >
                  <Show when={status()}>{(glyph) => <StatusGlyph status={glyph()} />}</Show>
                  <span>{statusText()}</span>
                </span>
                <Show when={props.delivery}>
                  <span data-sd-configurator-delivery="">{props.delivery}</span>
                </Show>
              </div>
            </div>
          </div>
        )
      }}
    </Root>
  )
}
