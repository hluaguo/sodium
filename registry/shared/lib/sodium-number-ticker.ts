import { definePrimitive } from "@ui-sdk/core"

export const tickerDigits = Array.from({ length: 10 }, (_, index) => index)

/** Format the value separately from its reels; key integer slots from the decimal point. */
export function tickerSlots(value: number, fractionDigits = 0) {
  const precision = Math.min(6, Math.max(0, Math.trunc(fractionDigits) || 0))
  const text = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: precision, maximumFractionDigits: precision,
  }).format(value)
  if (!Number.isFinite(value)) return { text, slots: [{ key: "non-finite", char: text, digit: false }] }
  const point = text.indexOf(".")
  const integer = point === -1 ? text.length : point
  let place = 0
  const slots = Array.from(text).map((char, index) => {
    const digit = /^[0-9]$/.test(char)
    const key = index < integer
      ? digit ? `integer-${text.slice(index, integer).replace(/\D/g, "").length}` : `separator-${text.slice(index, integer).replace(/\D/g, "").length}-${char}`
      : digit ? `fraction-${place++}` : "point"
    return { key, char, digit }
  })
  return { text, slots }
}

export const numberTickerPrimitive = definePrimitive({
  name: "number-ticker",
  options: { value: "number" },
  controlled: ["value"],
  state: (options: { value?: number }) => ({ value: options.value ?? 0 }),
  sync: options => ({ value: options.value ?? 0 }),
  api: () => ({}),
  agent: { actions: [] },
  slots: slot => ({ root: slot({}) }),
})
