export type ColorSwatchProps = {
  label: string
  hex: string
  value?: string
  description?: string
  compareTo?: string
  disabled?: boolean
  onCopy?: (text: string) => void
}

export function swatchHex(input: string) {
  const value = input.trim().replace(/^#/, "")
  if (!/^(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(value)) return
  return "#" + (value.length === 3 ? value.replace(/./g, "$&$&") : value).toUpperCase()
}

function parseHex(hex: string) {
  return [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((channel) => {
    const s = channel / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA)
  const lumB = relativeLuminance(hexB)
  const lighter = Math.max(lumA, lumB)
  const darker = Math.min(lumA, lumB)
  return (lighter + 0.05) / (darker + 0.05)
}

function formatContrast(ratio: number): string {
  return `${ratio.toFixed(1)}:1`
}

function contrastInk(hex: string): string {
  return contrastRatio(hex, "#000000") >= contrastRatio(hex, "#FFFFFF") ? "#000000" : "#FFFFFF"
}

export function swatchDetails(props: ColorSwatchProps) {
  const hex = swatchHex(props.hex)
  const surface = props.compareTo ? swatchHex(props.compareTo) : undefined
  const ratio = hex && surface ? formatContrast(contrastRatio(hex, surface)) : undefined
  const text = props.value ?? hex ?? props.hex
  return {
    hex,
    text,
    ink: hex ? contrastInk(hex) : undefined,
    ratio,
    description: hex
      ? [props.description, text, ratio && `${ratio} against ${surface}`].filter(Boolean).join(". ")
      : "Invalid hex color",
    disabled: !!props.disabled || !hex || !text,
  }
}
