export type PreviewViewport = "desktop" | "mobile"
export type PreviewTheme = "dark" | "light"

export type PreviewElementSpec = {
  id: string
  label: string
  slot: string
  selector: string
  bounds: { width: number; height: number }
  styles: { font: string; padding: string; radius: string; contrast: string }
  issue?: string
}

export type DesignPin = Pick<PreviewElementSpec, "slot" | "selector" | "bounds" | "styles"> & {
  elementId: string
  note: string
  viewport: PreviewViewport
  theme: PreviewTheme
  url: string
}

export type DesignPreviewProps = {
  url: string
  elements: readonly PreviewElementSpec[]
  defaultDesignMode?: boolean
  defaultViewport?: PreviewViewport
  defaultTheme?: PreviewTheme
  headingLevel?: 2 | 3 | 4
  onPinChange?: (pin: DesignPin | null) => void
  onSendPin?: (pin: DesignPin) => void
}

export type PreviewSelection = Pick<DesignPin, "note" | "viewport" | "theme"> & { elementId: string | null }
export type PreviewSizes = Map<string, PreviewElementSpec["bounds"]>

export function previewSizes(targets: Iterable<HTMLElement>): PreviewSizes {
  const sizes: PreviewSizes = new Map()
  for (const target of targets) {
    const { offsetWidth: width, offsetHeight: height, dataset } = target
    if (width && height && dataset.previewId !== undefined) sizes.set(dataset.previewId, { width, height })
  }
  return sizes
}

export function previewLabel(element: PreviewElementSpec, elements: readonly PreviewElementSpec[]) {
  const name = element.label.replaceAll("\n", " ")
  const repeated = elements.some((item) => item.id !== element.id && item.label.replaceAll("\n", " ") === name)
  return repeated ? `Pin ${name} (${element.id})` : `Pin ${name}`
}

export function initialSelection(props: DesignPreviewProps): PreviewSelection {
  const target = props.elements.find((element) => element.issue) ?? props.elements[0]
  return {
    elementId: props.defaultDesignMode === false ? null : (target?.id ?? null),
    viewport: props.defaultViewport ?? "desktop",
    theme: props.defaultTheme ?? "light",
    note: "",
  }
}

export function designPin(
  props: DesignPreviewProps,
  selection: PreviewSelection,
  sizes: PreviewSizes,
): DesignPin | null {
  const element = props.elements.find((item) => item.id === selection.elementId)
  if (!element) return null
  const { id, slot, selector, bounds, styles } = element
  return { ...selection, elementId: id, slot, selector, bounds: sizes.get(id) ?? bounds, styles, url: props.url }
}

export const previewTokens = [
  ["font", "Font"],
  ["padding", "Padding"],
  ["radius", "Radius"],
  ["contrast", "Contrast"],
] as const

export function previewSize(bounds: PreviewElementSpec["bounds"]) {
  return `${bounds.width} × ${bounds.height} px`
}

function inlineCode(value: string) {
  const fence = "`".repeat(1 + Math.max(0, ...(value.match(/`+/g) ?? []).map((run) => run.length)))
  return fence + (value.includes("`") ? ` ${value} ` : value) + fence
}

export function formatDesignPin(pin: DesignPin) {
  const lines = [
    `**Design pin** ${inlineCode(pin.elementId)}`,
    `- Page ${inlineCode(pin.url)} (${pin.viewport}, ${pin.theme})`,
    `- Slot ${inlineCode(pin.slot)}`,
    `- Selector ${inlineCode(pin.selector)}`,
    `- Bounds ${previewSize(pin.bounds)}`,
    ...previewTokens.map(([key, label]) => `- ${label} ${inlineCode(pin.styles[key])}`),
  ]
  if (pin.note.trim()) lines.push("", `**Fix** ${pin.note.trim()}`)
  return lines.join("\n")
}

export const previewIcons = {
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2a16 16 0 0 1 0 20 16 16 0 0 1 0-20Z",
  desktop: "M4 3h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V5q0-2 2-2ZM12 17v4m-4 0h8",
  mobile: "M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2Zm3 17h2",
  dark: "M20.5 14.5A9 9 0 0 1 9.5 3.5a9 9 0 1 0 11 11Z",
  light:
    "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  inspect: "M9 3H5a2 2 0 0 0-2 2v4m12-6h4a2 2 0 0 1 2 2v4M3 15v4a2 2 0 0 0 2 2h4m1-11 11 4-5 2-2 5Z",
  pin: "m15 3 6 6m-5-5-6 5-4 1-1 1 8 8 1-1 1-4 5-6M9 15l-6 6",
  close: "m6 6 12 12M6 18 18 6",
  summary: "m12 2 10 5-10 5L2 7Zm-10 10 10 5 10-5M2 17l10 5 10-5",
  button: "M4 12h16m-6-6 6 6-6 6",
  caption: "M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm1 0V7a5 5 0 0 1 10 0v3m-5 4v3",
  send: "M5 19 19 5M6 5h13v13",
  check: "m4 12 5 5L20 6",
}
