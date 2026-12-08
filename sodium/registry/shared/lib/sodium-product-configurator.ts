import { createChange, definePrimitive, elements, type ChangeDetails } from "@ui-sdk/core"

/** One selectable value of a product option, like a finish or a width. */
export type ProductChoice = {
  value: string
  label: string
  /** Added to the base unit price. Negative values reduce it. */
  price?: number
  /** CSS color painted in the swatch when the option displays swatches. */
  swatch?: string
  /** Short description shown while this choice is selected. */
  detail?: string
  /** Units left. `0` marks the choice sold out; low numbers show a stock note. */
  stock?: number
  /** Selections that exclude this choice, by option id: `{ width: ["160"] }`. */
  unavailableWith?: Record<string, string[]>
}

/** A required single choice, rendered as a radio group. */
export type ProductOption = {
  id: string
  label: string
  /** `"swatch"` paints each choice's color; `"text"` shows labeled pills. Defaults to `"text"`. */
  display?: "swatch" | "text"
  choices: ProductChoice[]
}

/** An optional extra that can be added on top of the selected options. */
export type ProductAddOn = {
  id: string
  label: string
  price: number
  detail?: string
}

/** Quantity breaks applied to the configured subtotal. */
export type ProductVolumeDiscount = {
  minQuantity: number
  percent: number
}

/** The full configuration: one choice per option, chosen add-ons and a quantity. */
export type ProductConfiguration = {
  selections: Record<string, string>
  addOns: string[]
  quantity: number
}

export type ProductQuoteLine = {
  id: string
  kind: "base" | "option" | "add-on" | "discount"
  label: string
  /** Amount per unit for base, options and add-ons; the whole reduction for a discount. */
  amount: number
}

export type ProductQuote = {
  unitPrice: number
  quantity: number
  subtotal: number
  discount: number
  discountPercent: number
  total: number
  lines: ProductQuoteLine[]
  /** Highest quantity the current selections allow. */
  maxQuantity: number
  /** The scarcest selected choice when five or fewer remain. */
  lowStock: { option: string; choice: string; stock: number } | null
  /** The next quantity break the shopper could reach. */
  nextDiscount: ProductVolumeDiscount | null
}

/** What a preview render function receives to draw the configured product. */
export type ProductPreviewState = {
  selections: Record<string, string>
  /** The selected choice of each option, by option id. */
  choices: Record<string, ProductChoice>
  addOns: string[]
  quantity: number
}

export type ProductConfiguratorReason = "choose" | "add-on" | "quantity" | "reset"
export type ProductActionStatus = "idle" | "pending" | "done" | "error"

export type ProductActionDetails = {
  reason: "submit"
  configuration: ProductConfiguration
  event?: Event
}

export type ProductConfiguratorOptions = {
  basePrice?: number
  options?: ProductOption[]
  addOns?: ProductAddOn[]
  discounts?: ProductVolumeDiscount[]
  maxQuantity?: number
  value?: ProductConfiguration
  defaultValue?: Partial<ProductConfiguration>
  onValueChange?: (value: ProductConfiguration, details: ChangeDetails<ProductConfiguratorReason>) => void
  /** Runs the primary action. Return a Promise to show progress; resolve a string to replace the confirmation. */
  onAction?: (quote: ProductQuote, details: ProductActionDetails) => unknown
}

type ProductConfiguratorState = {
  value: ProductConfiguration
  status: ProductActionStatus
  message: string
  notice: string
}

const DEFAULT_MAX = 10
const LOW_STOCK = 5

const normalizeText = (value: string | number) => String(value).trim().toLowerCase()

/** The part key of a choice: option id and choice value, escaped and joined. */
export function choiceKey(option: string, value: string): string {
  return `${encodeURIComponent(option)}/${encodeURIComponent(value)}`
}

function parseChoiceKey(key: string): [string, string] {
  const [option = "", value = ""] = key.split("/")
  return [decodeURIComponent(option), decodeURIComponent(value)]
}

/** Why a choice can't be selected with the other selections, or `null` when it can. */
export function unavailableReason(
  choice: ProductChoice,
  selections: Record<string, string>,
  options: readonly ProductOption[],
): string | null {
  if (choice.stock === 0) return "Sold out"
  for (const [optionId, values] of Object.entries(choice.unavailableWith ?? {})) {
    const selected = selections[optionId]
    if (selected !== undefined && values.includes(selected)) {
      const option = options.find((item) => item.id === optionId)
      const label = option?.choices.find((item) => item.value === selected)?.label ?? selected
      return `Not available with ${label}`
    }
  }
  return null
}

/** Keeps every selection valid: unknown or excluded choices fall back to the first one that fits. */
export function normalizeConfiguration(
  options: readonly ProductOption[],
  addOns: readonly ProductAddOn[],
  config: Partial<ProductConfiguration> | undefined,
  maxQuantity = DEFAULT_MAX,
  changedOption?: string,
): { value: ProductConfiguration; adjusted: string[] } {
  const selections: Record<string, string> = {}
  const adjusted: string[] = []
  const wanted = config?.selections ?? {}
  // The option the shopper just changed wins; the others adapt around it.
  const order = changedOption
    ? [...options.filter((item) => item.id === changedOption), ...options.filter((item) => item.id !== changedOption)]
    : [...options]
  for (const option of order) selections[option.id] = wanted[option.id] ?? ""
  for (let pass = 0; pass < 2; pass++) {
    for (const option of order) {
      const current = option.choices.find((choice) => choice.value === selections[option.id])
      if (current && !unavailableReason(current, selections, options)) continue
      const fallback =
        option.choices.find((choice) => !unavailableReason(choice, selections, options)) ?? option.choices[0]
      if (!fallback) continue
      if (current && current.value !== fallback.value && pass === 0) {
        adjusted.push(
          `${option.label} changed to ${fallback.label}; ${current.label} is ${unavailableReason(current, selections, options)?.toLowerCase()}.`,
        )
      }
      selections[option.id] = fallback.value
    }
  }
  const known = new Set(addOns.map((item) => item.id))
  const chosen = new Set(config?.addOns ?? [])
  const max = Math.max(1, quantityLimit(options, selections, maxQuantity))
  const quantity = Math.min(max, Math.max(1, Math.round(config?.quantity ?? 1)))
  return {
    value: {
      selections,
      addOns: addOns.filter((item) => known.has(item.id) && chosen.has(item.id)).map((item) => item.id),
      quantity,
    },
    adjusted,
  }
}

function quantityLimit(options: readonly ProductOption[], selections: Record<string, string>, maxQuantity: number) {
  let max = maxQuantity
  for (const option of options) {
    const choice = option.choices.find((item) => item.value === selections[option.id])
    if (choice?.stock !== undefined) max = Math.min(max, choice.stock)
  }
  return max
}

/** The selected choice of each option, for preview render functions. */
export function previewState(options: readonly ProductOption[], value: ProductConfiguration): ProductPreviewState {
  const choices: Record<string, ProductChoice> = {}
  for (const option of options) {
    const choice = option.choices.find((item) => item.value === value.selections[option.id])
    if (choice) choices[option.id] = choice
  }
  return { selections: value.selections, choices, addOns: value.addOns, quantity: value.quantity }
}

/** Unit price, quantity break and total for a configuration. */
export function quoteProduct(
  basePrice: number,
  options: readonly ProductOption[],
  addOns: readonly ProductAddOn[],
  discounts: readonly ProductVolumeDiscount[],
  value: ProductConfiguration,
  maxQuantity = DEFAULT_MAX,
): ProductQuote {
  const lines: ProductQuoteLine[] = [{ id: "base", kind: "base", label: "Base", amount: basePrice }]
  let unitPrice = basePrice
  let lowStock: ProductQuote["lowStock"] = null
  for (const option of options) {
    const choice = option.choices.find((item) => item.value === value.selections[option.id])
    if (!choice) continue
    if (choice.price) {
      unitPrice += choice.price
      lines.push({
        id: `option:${option.id}`,
        kind: "option",
        label: `${option.label}: ${choice.label}`,
        amount: choice.price,
      })
    }
    if (
      choice.stock !== undefined &&
      choice.stock > 0 &&
      choice.stock <= LOW_STOCK &&
      (!lowStock || choice.stock < lowStock.stock)
    ) {
      lowStock = { option: option.label, choice: choice.label, stock: choice.stock }
    }
  }
  for (const addOn of addOns) {
    if (!value.addOns.includes(addOn.id)) continue
    unitPrice += addOn.price
    lines.push({ id: `add-on:${addOn.id}`, kind: "add-on", label: addOn.label, amount: addOn.price })
  }
  const sorted = [...discounts].sort((a, b) => a.minQuantity - b.minQuantity)
  const tier = sorted.filter((item) => value.quantity >= item.minQuantity).at(-1)
  const subtotal = unitPrice * value.quantity
  const discountPercent = tier?.percent ?? 0
  const discount = Math.round(subtotal * discountPercent) / 100
  if (discount)
    lines.push({
      id: "discount",
      kind: "discount",
      label: `${discountPercent}% off ${tier!.minQuantity}+`,
      amount: -discount,
    })
  const max = Math.max(1, quantityLimit(options, value.selections, maxQuantity))
  const nextDiscount = sorted.find((item) => item.minQuantity > value.quantity && item.minQuantity <= max) ?? null
  return {
    unitPrice,
    quantity: value.quantity,
    subtotal,
    discount,
    discountPercent,
    total: subtotal - discount,
    lines,
    maxQuantity: max,
    lowStock,
    nextDiscount,
  }
}

/** Prefix, suffix and fraction digits of a currency, to render prices digit by digit. */
export function currencyParts(
  currency = "USD",
  locale?: string,
): { prefix: string; suffix: string; fractionDigits: number } {
  const format = new Intl.NumberFormat(locale, { style: "currency", currency })
  const parts = format.formatToParts(1)
  const index = parts.findIndex((part) => part.type === "integer")
  const text = (list: Intl.NumberFormatPart[]) =>
    list
      .filter((part) => part.type === "currency" || part.type === "literal")
      .map((part) => part.value)
      .join("")
  return {
    prefix: text(parts.slice(0, Math.max(0, index))),
    suffix: text(parts.slice(index + 1).filter((part) => part.type !== "decimal" && part.type !== "fraction")),
    fractionDigits: format.resolvedOptions().maximumFractionDigits ?? 2,
  }
}

/** Formats an amount, dropping zero cents. `signed` adds a `+` to positive deltas. */
export function formatPrice(amount: number, currency = "USD", locale?: string, signed = false): string {
  const whole = Number.isInteger(amount)
  const text = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : undefined,
    maximumFractionDigits: whole ? 0 : undefined,
  }).format(Math.abs(amount))
  if (amount < 0) return `−${text}`
  return signed && amount > 0 ? `+${text}` : text
}

/** Whether a price has cents, so animated totals keep two decimals only when needed. */
export function hasCents(...amounts: number[]): boolean {
  return amounts.some((amount) => !Number.isInteger(Math.round(amount * 100) / 100))
}

const ARROWS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"] as const

/**
 * Configure a product: one choice per option, optional add-ons and a
 * quantity, with the price recalculated as selections change. Choices that
 * conflict with the rest are disabled with a reason, and selections that stop
 * fitting move to the first choice that does.
 */
export const productConfiguratorPrimitive = definePrimitive({
  name: "product-configurator",
  options: {
    basePrice: "number",
    options: "value",
    addOns: "value",
    discounts: "value",
    maxQuantity: "number",
    value: "value",
    defaultValue: "value",
    onValueChange: "callback",
    onAction: "action",
  },
  controlled: ["value"],
  state: (options: ProductConfiguratorOptions): ProductConfiguratorState => ({
    value: normalizeConfiguration(
      options.options ?? [],
      options.addOns ?? [],
      options.value ?? options.defaultValue,
      options.maxQuantity,
    ).value,
    status: "idle",
    message: "",
    notice: "",
  }),
  sync: (options) =>
    options.value === undefined
      ? {}
      : {
          value: normalizeConfiguration(options.options ?? [], options.addOns ?? [], options.value, options.maxQuantity)
            .value,
        },
  api: (context) => {
    const change = createChange(context)
    const productOptions = () => context.options().options ?? []
    const addOnList = () => context.options().addOns ?? []
    const max = () => context.options().maxQuantity ?? DEFAULT_MAX
    const value = () => context.store.get().value
    let run = 0

    const resolveOption = (ref: string | number) => {
      const all = productOptions()
      const text = normalizeText(ref)
      const match =
        all.find((item) => item.id.toLowerCase() === text || item.label.toLowerCase() === text) ??
        (/^\d+$/.test(text) ? all[Number(text) - 1] : undefined)
      if (match) return match
      throw new Error(`No option "${ref}". Options: ${all.map((item) => item.label).join(", ")}.`)
    }
    const resolveChoice = (option: ProductOption, ref: string | number) => {
      const text = normalizeText(ref)
      const match = option.choices.find(
        (item) => item.value.toLowerCase() === text || item.label.toLowerCase() === text,
      )
      if (match) return match
      throw new Error(`No ${option.label} "${ref}". Choices: ${option.choices.map((item) => item.label).join(", ")}.`)
    }
    const resolveAddOn = (ref: string | number) => {
      const all = addOnList()
      const text = normalizeText(ref)
      const match = all.find((item) => item.id.toLowerCase() === text || item.label.toLowerCase() === text)
      if (match) return match
      throw new Error(`No add-on "${ref}". Add-ons: ${all.map((item) => item.label).join(", ") || "none"}.`)
    }
    const commit = (
      next: Partial<ProductConfiguration>,
      reason: ProductConfiguratorReason,
      event?: Event,
      changedOption?: string,
    ) => {
      const { value: normalized, adjusted } = normalizeConfiguration(
        productOptions(),
        addOnList(),
        { ...value(), ...next },
        max(),
        changedOption,
      )
      if (JSON.stringify(normalized) === JSON.stringify(value())) return false
      const notice = adjusted.join(" ")
      const done = change("value", normalized, { reason, event, adjusted })
      if (done || context.options().value !== undefined) {
        context.store.set({
          notice,
          ...(context.store.get().status === "pending" ? {} : { status: "idle", message: "" }),
        })
      }
      return done
    }
    const setQuantity = (quantity: number, event?: Event) => {
      if (!Number.isFinite(quantity)) throw new Error(`Quantity must be a number, not "${quantity}".`)
      return commit({ quantity: Math.round(quantity) }, "quantity", event)
    }
    const quote = () =>
      quoteProduct(
        context.options().basePrice ?? 0,
        productOptions(),
        addOnList(),
        context.options().discounts ?? [],
        value(),
        max(),
      )

    return {
      quote,
      productOptions,
      /** Options with their choices, add-ons and quantity, for agents. */
      items: () => {
        const { selections, addOns, quantity } = value()
        return [
          ...productOptions().flatMap((option) =>
            option.choices.map((choice) => ({
              value: choice.value,
              label: `${option.label}: ${choice.label}`,
              kind: "choice",
              option: option.label,
              selected: selections[option.id] === choice.value,
              unavailable: unavailableReason(choice, selections, productOptions()) ?? undefined,
              price: choice.price ?? 0,
            })),
          ),
          ...addOnList().map((addOn) => ({
            value: addOn.id,
            label: addOn.label,
            kind: "add-on",
            checked: addOns.includes(addOn.id),
            price: addOn.price,
          })),
          { value: "quantity", label: "Quantity", kind: "quantity", quantity, max: quote().maxQuantity },
        ]
      },
      /** Select a choice of an option, both by id or label: `choose("Finish", "Oak")`. */
      choose: (option: string | number, choice: string | number, event?: Event) => {
        const target = resolveOption(option)
        const picked = resolveChoice(target, choice)
        const reason = unavailableReason(picked, { ...value().selections, [target.id]: picked.value }, productOptions())
        if (reason) throw new Error(`${target.label} ${picked.label} can't be selected: ${reason}.`)
        if (value().selections[target.id] === picked.value) return false
        return commit({ selections: { ...value().selections, [target.id]: picked.value } }, "choose", event, target.id)
      },
      /** Add or remove an add-on by id or label. */
      setAddOn: (addOn: string | number, on: boolean = true, event?: Event) => {
        const { id } = resolveAddOn(addOn)
        const current = value().addOns
        if (current.includes(id) === on) return false
        return commit({ addOns: on ? [...current, id] : current.filter((item) => item !== id) }, "add-on", event)
      },
      toggleAddOn: (addOn: string, event?: Event) => {
        const { id } = resolveAddOn(addOn)
        return commit(
          {
            addOns: value().addOns.includes(id)
              ? value().addOns.filter((item) => item !== id)
              : [...value().addOns, id],
          },
          "add-on",
          event,
        )
      },
      /** Set how many to order, clamped to stock and the maximum. */
      setQuantity,
      increment: (event?: Event) => setQuantity(value().quantity + 1, event),
      decrement: (event?: Event) => setQuantity(value().quantity - 1, event),
      /** Go back to the starting configuration. */
      reset: (event?: Event) =>
        commit(
          normalizeConfiguration(productOptions(), addOnList(), context.options().defaultValue, max()).value,
          "reset",
          event,
        ),
      /** Run the primary action, like adding the configuration to a cart. */
      submit: (event?: Event) => {
        if (context.store.get().status === "pending") return false
        const handler = context.options().onAction
        const id = ++run
        const settle = (status: ProductActionStatus, message: string) => {
          if (id === run) context.store.set({ status, message })
        }
        let result: unknown
        try {
          result = handler?.(quote(), { reason: "submit", configuration: value(), event })
        } catch (error) {
          settle("error", error instanceof Error ? error.message : "")
          return false
        }
        if (result && typeof (result as Promise<unknown>).then === "function") {
          context.store.set({ status: "pending", message: "" })
          ;(result as Promise<unknown>).then(
            (resolved) => settle("done", typeof resolved === "string" ? resolved : ""),
            (error: unknown) => settle("error", error instanceof Error ? error.message : ""),
          )
          return true
        }
        settle("done", typeof result === "string" ? result : "")
        return true
      },
      /** Arrow keys move the selection inside one option, skipping unavailable choices. */
      keydown: (event: KeyboardEvent, option: string) => {
        if (!(ARROWS as readonly string[]).includes(event.key)) return
        const target = productOptions().find((item) => item.id === option)
        if (!target) return
        const parts = elements<{ value: string }>(context, "choice").filter(
          (part) => parseChoiceKey(part.key)[0] === option,
        )
        const enabled = parts.filter((part) => {
          const choice = target.choices.find((item) => item.value === parseChoiceKey(part.key)[1])
          return (
            choice && !unavailableReason(choice, { ...value().selections, [option]: choice.value }, productOptions())
          )
        })
        if (!enabled.length) return
        event.preventDefault()
        const from = enabled.findIndex((part) => part.el === event.target)
        const rtl = getComputedStyle(event.currentTarget as Element).direction === "rtl"
        const forward = event.key === "ArrowDown" || event.key === (rtl ? "ArrowLeft" : "ArrowRight")
        const index =
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? enabled.length - 1
              : forward
                ? (from + 1) % enabled.length
                : (from - 1 + enabled.length) % enabled.length
        const next = enabled[index]!
        next.el.focus()
        const [, choice] = parseChoiceKey(next.key)
        if (value().selections[option] !== choice) {
          commit({ selections: { ...value().selections, [option]: choice } }, "choose", event, option)
        }
      },
    }
  },
  agent: {
    actions: ["choose", "setAddOn", "setQuantity", "increment", "decrement", "reset", "submit"],
    items: (api) => api.items(),
  },
  slots: (slot) => ({
    root: slot<
      {},
      { value: ProductConfiguration; quote: ProductQuote; status: ProductActionStatus; message: string; notice: string }
    >({
      attrs: (state) => ({ "data-status": state.status === "idle" ? undefined : state.status }),
      state: (state, part) => ({
        value: state.value,
        quote: part.api.quote(),
        status: state.status,
        message: state.message,
        notice: state.notice,
      }),
    }),
    stage: slot({
      attrs: () => ({}),
      bind: (el, part) => {
        // Restart a short settle animation on every change by alternating two identical keyframes.
        let last = JSON.stringify(part.store.get().value)
        return part.store.subscribe(() => {
          const next = JSON.stringify(part.store.get().value)
          if (next === last) return
          last = next
          el.dataset.pulse = el.dataset.pulse === "a" ? "b" : "a"
        })
      },
    }),
    optionGroup: slot<{ option: string }>({
      props: { option: "string" },
      role: "radiogroup",
      keys: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"],
      on: { keydown: (event, { api, props }) => api.keydown(event as KeyboardEvent, props.option) },
    }),
    choice: slot<{ value: string }>({
      props: { value: "string" },
      role: "radio",
      focus: "roving",
      attrs: (state, part) => {
        const [optionId, choiceValue] = parseChoiceKey(part.key)
        const options = part.api.productOptions()
        const option = options.find((item) => item.id === optionId)
        const choice = option?.choices.find((item) => item.value === choiceValue)
        const selected = state.value.selections[optionId] === choiceValue
        const unavailable = choice
          ? unavailableReason(choice, { ...state.value.selections, [optionId]: choiceValue }, options)
          : "Unknown"
        const stop =
          selected ||
          (!state.value.selections[optionId] &&
            option?.choices.find((item) => !unavailableReason(item, state.value.selections, options))?.value ===
              choiceValue)
        return {
          type: "button",
          "aria-checked": String(selected),
          "aria-disabled": unavailable ? "true" : undefined,
          tabindex: stop ? "0" : "-1",
          "data-unavailable": unavailable ? "" : undefined,
        }
      },
      press: ({ api, key }, event) => {
        const [option, choice] = parseChoiceKey(key)
        try {
          api.choose(option, choice, event)
        } catch {
          /* unavailable choices explain themselves */
        }
      },
    }),
    addOn: slot<{ value: string }>({
      props: { value: "string" },
      role: "checkbox",
      focus: "native",
      attrs: (state, part) => ({ type: "button", "aria-checked": String(state.value.addOns.includes(part.key)) }),
      press: ({ api, key }, event) => {
        api.toggleAddOn(key, event)
      },
    }),
    decrement: slot({
      attrs: (state) => ({ type: "button", "aria-disabled": state.value.quantity <= 1 ? "true" : undefined }),
      press: ({ api, store }, event) => {
        if (store.get().value.quantity > 1) api.decrement(event)
      },
    }),
    increment: slot({
      attrs: (state, part) => ({
        type: "button",
        "aria-disabled": state.value.quantity >= part.api.quote().maxQuantity ? "true" : undefined,
      }),
      press: ({ api }, event) => {
        if (api.quote().quantity < api.quote().maxQuantity) api.increment(event)
      },
    }),
    submit: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled": state.status === "pending" ? "true" : undefined,
        "aria-busy": state.status === "pending" ? "true" : undefined,
        "data-pending": state.status === "pending" ? "" : undefined,
      }),
      press: ({ api }, event) => {
        api.submit(event)
      },
    }),
  }),
})
