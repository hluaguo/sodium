export type BrandSurface = "light" | "dark"
export type BrandColorFormat = "hex" | "oklch" | "token"
export type BrandKitSection = "marks" | "palette" | "typography"

export type BrandMarkBase = {
  id: string
  name: string
  usage: string
  spec: string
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

export function inspectBrandMark(
  event: Pick<PointerEvent, "clientX" | "clientY" | "pointerType" | "type"> & { currentTarget: HTMLElement },
) {
  const stage = event.currentTarget
  if (
    event.type !== "pointermove" ||
    event.pointerType === "touch" ||
    stage.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    stage.style.removeProperty("--_brand-x")
    stage.style.removeProperty("--_brand-y")
    delete stage.dataset.inspecting
    return
  }
  const box = stage.getBoundingClientRect()
  const axis = (offset: number, length: number) =>
    String(Math.max(-1, Math.min(1, (2 * offset) / Math.max(length, 1) - 1)))
  stage.style.setProperty("--_brand-x", axis(event.clientX - box.left, box.width))
  stage.style.setProperty("--_brand-y", axis(event.clientY - box.top, box.height))
  stage.dataset.inspecting = ""
}

const WEIGHT_LABELS: Record<number, string> = {
  300: "Light",
  400: "Regular",
  500: "Medium",
  600: "Semibold",
  700: "Bold",
}

export function weightLabel(weight: number): string {
  return WEIGHT_LABELS[weight] ?? String(weight)
}

export function formatBrandColor(color: BrandColor, format: BrandColorFormat): string {
  if (format === "oklch") return color.oklch
  if (format === "token") return `var(${color.token})`
  return color.hex.toUpperCase()
}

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
