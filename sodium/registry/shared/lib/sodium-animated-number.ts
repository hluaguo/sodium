import { definePrimitive } from "@ui-sdk/core"

export const animatedNumberPrimitive = definePrimitive({
  name: "animated-number",
  options: { value: "number" },
  controlled: ["value"],
  state: (options: { value?: number }) => ({ value: options.value ?? 0 }),
  sync: (options) => ({ value: options.value ?? 0 }),
  api: () => ({}),
  agent: { actions: [] },
  slots: (slot) => ({ root: slot({}) }),
})

export const digits = Array.from({ length: 10 }, (_, index) => index)

export function formatNumber(value: number, fractionDigits = 0, locale = "en-US") {
  const precision = Math.min(6, Math.max(0, Math.trunc(fractionDigits) || 0))
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  }).format(value)
}
