export type BrandSurface = "light" | "dark"
export type BrandColorFormat = "hex" | "oklch" | "token"
export type BrandKitSection = "marks" | "palette" | "typography"

export type BrandMarkBase = {
  id: string
  name: string
  usage: string
  spec: string
  /** Clean SVG source copied when the user activates Copy SVG. */
  svg: string
}

export type BrandColor = {
  id: string
  name: string
  token: string
  hex: string
  oklch: string
  role: string
}

export type BrandTypeScale = {
  id: string
  role: string
  size: string
  lineHeight: string
  tracking?: string
  sample: string
}

export type BrandTypeface = {
  id: string
  name: string
  role: string
  stack: string
  weights: number[]
  sample: string
  scale: BrandTypeScale[]
}

export type BrandCopyPayload = {
  kind: "svg" | "color" | "type" | "tokens"
  id: string
  label: string
  value: string
}

export const BRAND_SURFACE_HEX: Record<BrandSurface, string> = {
  light: "#FFFFFF",
  dark: "#181818",
}

const WEIGHT_LABELS: Record<number, string> = {
  300: "Light",
  400: "Regular",
  500: "Medium",
  600: "Semibold",
  700: "Bold",
}

/** Human label for a numeric font weight. */
export function weightLabel(weight: number): string {
  return WEIGHT_LABELS[weight] ?? String(weight)
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, "")
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean.slice(0, 6)
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return [24, 24, 24]
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ]
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((channel) => {
    const s = channel / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG 2.1 contrast ratio between two hex colors (1 to 21). */
export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA)
  const lumB = relativeLuminance(hexB)
  const lighter = Math.max(lumA, lumB)
  const darker = Math.min(lumA, lumB)
  return (lighter + 0.05) / (darker + 0.05)
}

/** Format a WCAG contrast ratio like `"17.8:1"`. */
export function formatContrast(ratio: number): string {
  return `${ratio.toFixed(1)}:1`
}

/** Pick readable monochrome ink over a swatch chip. */
export function contrastInk(hex: string): string {
  return contrastRatio(hex, "#181818") >= contrastRatio(hex, "#FAFAFA") ? "#181818" : "#FAFAFA"
}

/** Format a brand swatch in the selected representation. */
export function formatBrandColor(color: BrandColor, format: BrandColorFormat): string {
  if (format === "oklch") return color.oklch
  if (format === "token") return `var(${color.token})`
  return color.hex.toUpperCase()
}

/** Build a copyable CSS snippet for one type scale step at a chosen weight. */
export function formatTypeScaleCss(typeface: BrandTypeface, step: BrandTypeScale, weight: number): string {
  const lines = [
    `font-family: ${typeface.stack};`,
    `font-size: ${step.size};`,
    `font-weight: ${weight};`,
    `line-height: ${step.lineHeight};`,
  ]
  if (step.tracking) lines.push(`letter-spacing: ${step.tracking};`)
  return lines.join("\n")
}

/** Build a copyable `:root` CSS variable block for the entire brand kit. */
export function formatBrandTokensCss(
  name: string,
  palette: readonly BrandColor[],
  typography: readonly BrandTypeface[],
): string {
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "brand"
  const lines = [
    `/* ${name} visual identity tokens */`,
    ":root {",
    ...palette.map((color) => `  ${color.token}: ${color.oklch}; /* ${color.hex.toUpperCase()} */`),
    ...typography.map((tf) => `  --${slug}-font-${tf.id}: ${tf.stack};`),
    "}",
  ]
  return lines.join("\n")
}

/** Write text to the clipboard without throwing in restricted browser contexts. */
export async function copyBrandText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fall through to execCommand fallback.
    }
  }
  if (typeof document === "undefined") return false
  try {
    const field = document.createElement("textarea")
    field.value = text
    field.setAttribute("readonly", "")
    field.style.position = "fixed"
    field.style.opacity = "0"
    field.style.pointerEvents = "none"
    document.body.append(field)
    field.select()
    const ok = document.execCommand("copy")
    field.remove()
    return ok
  } catch {
    return false
  }
}
