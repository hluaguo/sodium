import {
  currencyParts,
  formatPrice,
  hasCents,
  normalizeConfiguration,
  previewState,
  quoteProduct,
  unavailableReason,
  type ProductConfiguration,
  type ProductConfiguratorOptions,
  type ProductOption,
} from "./sodium-product-configurator"

type Product = ProductConfiguratorOptions & {
  options: ProductOption[]
  basePrice: number
  currency?: string
  locale?: string
}

export function productOverview(product: Product, selected?: Partial<ProductConfiguration>) {
  const { options, addOns = [], discounts = [], maxQuantity } = product
  const { value } = normalizeConfiguration(options, addOns, selected ?? product.defaultValue, maxQuantity)
  const quote = quoteProduct(product.basePrice, options, addOns, discounts, value, maxQuantity)
  const option = options[0]
  const money = currencyParts(product.currency, product.locale)
  return {
    value,
    total: quote.total,
    money,
    digits: hasCents(quote.total) ? money.fractionDigits : 0,
    price: formatPrice(quote.total, product.currency, product.locale),
    preview: previewState(options, value),
    option:
      option && option.choices.length > 1
        ? {
            label: option.label,
            selected: value.selections[option.id],
            choices: option.choices.map((choice) => ({
              ...choice,
              disabled: !!unavailableReason(choice, { ...value.selections, [option.id]: choice.value }, options),
            })),
          }
        : undefined,
    choose(choice: string) {
      const selections = { ...value.selections, [option.id]: choice }
      return normalizeConfiguration(options, addOns, { ...value, selections }, maxQuantity, option.id).value
    },
  }
}
