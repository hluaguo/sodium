import type { ElementHandle, Page } from "playwright-core"
import { roleRoot, type RoleTarget } from "./targets.ts"

const PAGE_SIZE = 50

type AXValue = { value?: string | number | boolean | null }
export type AXNode = {
  nodeId: string
  ignored?: boolean
  role?: AXValue
  name?: AXValue
  description?: AXValue
  value?: AXValue
  properties?: { name: string; value: AXValue }[]
  backendDOMNodeId?: number
}

export async function fullAccessibilityTree(page: Page): Promise<AXNode[]> {
  const cdp = await page.context().newCDPSession(page)
  try {
    const tree = (await cdp.send("Accessibility.getFullAXTree")) as { nodes: AXNode[] }
    return tree.nodes
  } finally {
    await cdp.detach().catch(() => {})
  }
}

export type QueryRow = { role: string; name: string; count: number; target: RoleTarget | null }

export async function queryAccessibility(
  page: Page,
  {
    role,
    name,
    exact,
    offset,
    scope,
  }: { role?: string; name?: string; exact: boolean; offset: number; scope?: string },
): Promise<{ matches: QueryRow[]; nextOffset: number | null }> {
  const root = await roleRoot(page, scope)
  const nodes = await fullAccessibilityTree(page)
  const pairs = new Set<string>()
  const rows: QueryRow[] = []
  let skipped = 0
  for (const node of nodes) {
    if (node.ignored) continue
    let ariaRole = String(node.role?.value ?? "")
    if (ariaRole === "image") ariaRole = "img"
    if (ariaRole !== ariaRole.toLowerCase() || !/[a-z]/.test(ariaRole)) continue
    if (role !== undefined && role !== ariaRole) continue
    const label = String(node.name?.value ?? "")
    if (name !== undefined) {
      const matches = exact ? label === name : label.toLowerCase().includes(name.toLowerCase())
      if (!matches) continue
    }
    const pair = JSON.stringify([ariaRole, label])
    if (pairs.has(pair)) continue
    pairs.add(pair)
    const count = await root
      .getByRole(ariaRole as Parameters<Page["getByRole"]>[0], { name: label, exact: true })
      .count()
    if (!count) continue
    if (skipped < offset) {
      skipped++
      continue
    }
    if (rows.length === PAGE_SIZE) return { matches: rows, nextOffset: offset + rows.length }
    let target: RoleTarget | null = null
    if (count === 1) {
      target = { by: "role", role: ariaRole, name: label }
      if (scope !== undefined) target.scope = scope
    }
    rows.push({ role: ariaRole, name: label, count, target })
  }
  return { matches: rows, nextOffset: null }
}

type Color = [number, number, number, number]
type ColorContext = Pick<CanvasRenderingContext2D, "clearRect" | "fillRect"> & {
  fillStyle: unknown
  getImageData(x: number, y: number, width: number, height: number): { data: Uint8ClampedArray }
}

function contrastTools() {
  function parseColor(value: string, ctx: ColorContext | null = null): Color | null {
    const match = /^(rgba?\(|color\(srgb )([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\)$/.exec(value)
    if (match) {
      const scale = match[1].startsWith("color") ? 255 : 1
      const color: Color = [+match[2] * scale, +match[3] * scale, +match[4] * scale, Number(match[5] ?? 1)]
      if (color.every(Number.isFinite) && color.every((n, i) => n <= (i === 3 ? 1 : 255))) return color
    }
    if (!ctx) return null
    ctx.fillStyle = "#000"
    ctx.fillStyle = value
    const parsed = ctx.fillStyle
    ctx.fillStyle = "#fff"
    ctx.fillStyle = value
    if (ctx.fillStyle !== parsed) return null
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    return [r, g, b, a / 255]
  }

  function composite(front: Color, back: Color, opacity = 1): Color {
    const behind = back[3] * (1 - front[3])
    const alpha = front[3] + behind
    if (!alpha) return [0, 0, 0, 0]
    const channel = (i: number) => (front[i] * front[3] + back[i] * behind) / alpha
    return [channel(0), channel(1), channel(2), alpha * opacity]
  }

  function luminance([r, g, b]: Color) {
    const linear = (n: number) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)
    return 0.2126 * linear(r / 255) + 0.7152 * linear(g / 255) + 0.0722 * linear(b / 255)
  }

  function contrastRatio(foreground: Color, background: Color) {
    const a = luminance(foreground)
    const b = luminance(background)
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
  }

  function requiredContrast(fontSizePx: number, weight: number) {
    return fontSizePx >= 24 || (fontSizePx >= 18.66 && weight >= 700) ? 3 : 4.5
  }

  return { parseColor, composite, contrastRatio, requiredContrast }
}

export const { parseColor, composite, contrastRatio, requiredContrast } = contrastTools()

function auditAccessibility({ region, tools }: { region: Node | null; tools: ReturnType<typeof contrastTools> }) {
  const root = region instanceof Element ? region : document.documentElement
  const controls = [
    'button,a[href],input:not([type="hidden"]),select,textarea',
    '[role="button"],[role="link"],[role="tab"],[role="checkbox"],[role="switch"]',
    '[role="combobox"],[role="slider"],[role="menuitem"]',
  ].join(",")
  const findings: Record<string, unknown>[] = []
  const byIssue: Record<string, number> = {}
  const compact = (value: string) => value.trim().replace(/\s+/g, " ").slice(0, 100)
  function selector(el: Element) {
    const path = []
    for (let node: Element | null = el; node; node = node.parentElement) {
      if (node.id) {
        path.unshift("#" + CSS.escape(node.id))
        break
      }
      const siblings = node.parentElement?.children
      const position = siblings ? Array.from(siblings).indexOf(node) + 1 : 1
      path.unshift(CSS.escape(node.localName) + ":nth-child(" + position + ")")
    }
    return path.join(" > ")
  }
  function flag(issue: string, el: Element, details: Record<string, unknown>) {
    byIssue[issue] = (byIssue[issue] ?? 0) + 1
    if (byIssue[issue] <= 5) findings.push({ issue, selector: selector(el), ...details })
  }

  const ctx = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true })
  const colors = new Map<string, Color | null>()
  function color(value: string) {
    if (!colors.has(value)) colors.set(value, tools.parseColor(value, ctx))
    return colors.get(value)
  }
  const schemes = getComputedStyle(document.documentElement).colorScheme.split(/\s+/)
  const dark =
    schemes.includes("dark") && (!schemes.includes("light") || matchMedia("(prefers-color-scheme: dark)").matches)
  const canvas: Color = dark ? [18, 18, 18, 1] : [255, 255, 255, 1]
  const rgb = (c: Color) => "rgb(" + c.slice(0, 3).map(Math.round).join(", ") + ")"
  const layers = new WeakMap<Element, { background: Color; opacity: number }>()
  function checkContrast(el: HTMLElement, text: string) {
    const style = getComputedStyle(el)
    const fontSizePx = parseFloat(style.fontSize)
    let foreground = color(style.color)
    if (!foreground?.[3] || !fontSizePx) return
    let background: Color = [0, 0, 0, 0]
    for (let node: Element | null = el; node; node = node.parentElement) {
      let layer = layers.get(node)
      if (!layer) {
        const css = getComputedStyle(node)
        const opacity = Number(css.opacity)
        if (!opacity || css.backgroundImage !== "none" || css.mixBlendMode !== "normal") return
        const fill = color(css.backgroundColor)
        if (!fill) return
        layer = { background: fill, opacity }
        layers.set(node, layer)
      }
      foreground = tools.composite(foreground, layer.background, layer.opacity)
      background = tools.composite(background, layer.background, layer.opacity)
    }
    foreground = tools.composite(foreground, canvas)
    background = tools.composite(background, canvas)
    const ratio = tools.contrastRatio(foreground, background)
    const required = tools.requiredContrast(fontSizePx, Number(style.fontWeight))
    if (ratio < required) {
      flag("low-contrast", el, {
        text,
        ratio: Math.round(ratio * 100) / 100,
        required,
        foreground: rgb(foreground),
        background: rgb(background),
        fontSizePx,
      })
    }
  }

  function ids(el: Element, attribute: string) {
    return el.getAttribute(attribute)?.trim().split(/\s+/).filter(Boolean) ?? []
  }
  function name(el: Element) {
    const labelledBy = ids(el, "aria-labelledby")
      .map((id) => document.getElementById(id)?.textContent)
      .join(" ")
    const labels =
      el instanceof HTMLInputElement ||
      el instanceof HTMLSelectElement ||
      el instanceof HTMLTextAreaElement ||
      el instanceof HTMLButtonElement
        ? Array.from(el.labels ?? [], (label) => label.textContent).join(" ")
        : ""
    let input = ""
    if (el instanceof HTMLInputElement) {
      if (el.type === "image") input = el.alt
      if (el.type === "button") input = el.value
      if (el.type === "submit" || el.type === "reset")
        input = el.getAttribute("value") ?? (el.type === "submit" ? "Submit" : "Reset")
    }
    const image = [...el.querySelectorAll("img[alt]")].find((img) => img.getAttribute("alt")?.trim())
    return compact(
      labelledBy.trim() ||
        el.getAttribute("aria-label")?.trim() ||
        labels.trim() ||
        el.getAttribute("title")?.trim() ||
        image?.getAttribute("alt") ||
        el.querySelector("svg title")?.textContent?.trim() ||
        el.textContent?.trim() ||
        input,
    )
  }

  let previousLevel = 0
  for (const el of [root, ...root.querySelectorAll("*")]) {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const { width, height } = el.getBoundingClientRect()
    if (!width || !height) continue
    if (!el.closest(':disabled,[aria-disabled="true" i],[inert]')) {
      if (el instanceof HTMLElement) {
        const text = compact(
          [...el.childNodes]
            .filter((n) => n.nodeType === Node.TEXT_NODE)
            .map((n) => n.textContent)
            .join(" "),
        )
        if (text) checkContrast(el, text)
      }
      if (el.matches(controls)) {
        const label = name(el)
        if (!label) flag("missing-accessible-name", el, { tag: el.localName, role: el.getAttribute("role") })
        if ((width < 24 || height < 24) && !(el.localName === "a" && getComputedStyle(el).display === "inline")) {
          flag("small-target", el, { width, height, label })
        }
      }
    }
    if (
      el instanceof HTMLImageElement &&
      !el.matches('[alt],[role="presentation"],[role="none"]') &&
      !el.closest('[aria-hidden="true" i]')
    ) {
      flag("missing-image-alt", el, { src: compact((el.getAttribute("src") || el.currentSrc).split(/[?#]/)[0]) })
    }
    for (const attribute of ["aria-labelledby", "aria-describedby"]) {
      const missingIds = ids(el, attribute).filter((id) => !document.getElementById(id))
      if (missingIds.length) flag("broken-aria-ref", el, { attribute, missingIds })
    }
    if (el.matches('h1,h2,h3,h4,h5,h6,[role="heading"][aria-level]')) {
      const level = Number(el.getAttribute("aria-level") ?? el.localName[1])
      if (!Number.isInteger(level) || level < 1) continue
      if (previousLevel && level > previousLevel + 1) {
        flag("heading-skip", el, { level, previousLevel, text: compact(el.textContent ?? "") })
      }
      previousLevel = level
    }
  }
  const total = Object.values(byIssue).reduce((sum, count) => sum + count, 0)
  return { audited: true, total, byIssue, omitted: total - findings.length, findings }
}

export async function inspectAccessibility(page: Page, region: ElementHandle | null = null) {
  const tools = await page.evaluateHandle(contrastTools)
  try {
    return await page.evaluate(auditAccessibility, { region, tools })
  } finally {
    await tools.dispose()
  }
}
