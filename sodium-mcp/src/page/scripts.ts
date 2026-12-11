/**
 * Small functions that run inside the inspected page. Playwright serializes each one with
 * toString(), so they must not close over anything from this module.
 */
import { readFileSync } from "node:fs"
import type { ElementHandle, JSHandle, Page } from "playwright-core"

declare global {
  interface Window {
    sodiumAgent?: {
      snapshot(): Record<string, unknown>[]
      act?(request: unknown, options?: unknown): Promise<unknown>
      query?(query: unknown, options?: unknown): Promise<unknown>
    }
    sodiumElementOf?(ref: string): Element | null | undefined
  }
}

/**
 * The in-page recorder and layout audit (observe.js), as a function Playwright serializes with toString().
 * A plain string would be evaluated as an expression that returns the function instead of calling it.
 */
const OBSERVER_SOURCE = readFileSync(new URL("./observe.js", import.meta.url), "utf8")
const OBSERVER = Object.assign((_: unknown): unknown => undefined, { toString: () => OBSERVER_SOURCE })

export type ObserverOptions = {
  target?: ElementHandle | null
  watch?: string | null
  watches?: Record<string, string>
  accessibility?: boolean
  region?: ElementHandle | null
  audit?: boolean
  bridgeSnapshots?: boolean
}

/** Start recording. The returned handle is a function that stops it and returns telemetry. */
export function startObserver(page: Page, options: ObserverOptions): Promise<JSHandle> {
  return page.evaluateHandle(OBSERVER, options)
}

export function auditLayout(page: Page, region: ElementHandle | null): Promise<Record<string, unknown>> {
  return page.evaluate(OBSERVER, { audit: true, region }) as Promise<Record<string, unknown>>
}

export type BridgeEntry = Record<string, unknown> & { ref: string; component?: string; label?: string }
export type PageState = { url: string; components: BridgeEntry[] | null }

export function readState(page: Page): Promise<PageState> {
  return page.evaluate(() => ({
    url: location.href,
    components: (typeof window.sodiumAgent?.snapshot === "function" ? window.sodiumAgent.snapshot() : null) as
      | BridgeEntry[]
      | null,
  }))
}

/** history.replaceState and pushState change the address without a navigation event. */
export async function currentUrl(page: Page): Promise<string> {
  try {
    return await page.evaluate(() => location.href)
  } catch {
    return page.url()
  }
}

export function scrollPage(page: Page, y: number) {
  return page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y)
}

/** Sodium-style pages switch themes with data-theme; everything else follows prefers-color-scheme. */
export async function applyTheme(page: Page, theme: "light" | "dark" | undefined) {
  if (!theme) return
  await page.evaluate((value) => {
    if (document.documentElement.hasAttribute("data-theme") || window.sodiumAgent) {
      document.documentElement.dataset.theme = value
    }
  }, theme)
}

export function nextFrames(page: Page) {
  return page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}

export function pageMedia(page: Page) {
  return page.evaluate(() => ({
    theme: matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
  }))
}

/** Wait for finite animations that are running now, such as a popup entrance. */
export async function settle(page: Page, timeoutMs = 2000): Promise<boolean> {
  try {
    await page.waitForFunction(
      () =>
        !document
          .getAnimations()
          .some(
            (animation) =>
              Number.isFinite(Number(animation.effect?.getComputedTiming().endTime)) &&
              (animation.pending || animation.playState === "running"),
          ),
      undefined,
      { timeout: timeoutMs, polling: 25 },
    )
    return true
  } catch {
    return false
  }
}

/** Why pointer input cannot reach `el`, or null. An open modal makes everything outside it inert. */
export function blockedReason(el: Element): string | null {
  const modal = document.querySelector(":modal")
  if (!el.closest("[inert]") && (!modal || modal.contains(el))) return null
  const open =
    modal ||
    [...document.querySelectorAll('[aria-modal="true"]')].find((d) => !d.closest("[inert]") && d.checkVisibility())
  if (!open) return "Target is inside an inert subtree."
  const named = (open.getAttribute("aria-labelledby") || "")
    .split(/\s+/)
    .map((id) => id && document.getElementById(id)?.textContent?.trim())
    .filter(Boolean)
    .join(" ")
  const name = open.getAttribute("aria-label") || named || open.getAttribute("data-slot") || open.localName
  return "Target is inert behind the open modal " + JSON.stringify(name) + ". Close it first, e.g. key Escape."
}

/** The part of `el` that paints: a scrolling or overflowing child's layout box can be much wider. */
export function visibleRegion(el: Element) {
  const rect = el.getBoundingClientRect()
  let { left, right, top, bottom } = rect
  for (let parent = el.parentElement; parent; parent = parent.parentElement) {
    const style = getComputedStyle(parent)
    const bounds = parent.getBoundingClientRect()
    if (style.overflowX !== "visible") {
      left = Math.max(left, bounds.left)
      right = Math.min(right, bounds.right)
    }
    if (style.overflowY !== "visible") {
      top = Math.max(top, bounds.top)
      bottom = Math.min(bottom, bounds.bottom)
    }
  }
  return { x: left, y: top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) }
}

/**
 * After `load`, wait for lazily loaded chunks and the first render they trigger: network idle
 * (500 ms without requests, at most 3 s), then 100 ms without DOM mutations (at most 1 s).
 */
export async function waitForRender(page: Page) {
  await page.waitForLoadState("networkidle", { timeout: 3000 }).catch(() => {})
  await page
    .evaluate(
      ({ quietMs, limitMs }) =>
        new Promise<void>((resolve) => {
          let timer = setTimeout(done, quietMs)
          const limit = setTimeout(done, limitMs)
          const observer = new MutationObserver(() => {
            clearTimeout(timer)
            timer = setTimeout(done, quietMs)
          })
          observer.observe(document, { childList: true, subtree: true, attributes: true, characterData: true })
          function done() {
            observer.disconnect()
            clearTimeout(timer)
            clearTimeout(limit)
            resolve()
          }
        }),
      { quietMs: 100, limitMs: 1000 },
    )
    .catch(() => {})
}

/** Focus events are synchronous. A page caller still appears on the stack when focus moves
 * from JavaScript, including a timer callback. Observing the event preserves native focus(). */
export function trackPathFocus() {
  const before = document.activeElement
  let focused: EventTarget | null = null
  let callers: string[] = []
  const controller = new AbortController()
  window.addEventListener(
    "focusin",
    (event) => {
      focused = event.target
      callers = (new Error().stack ?? "")
        .split("\n")
        .slice(2)
        .filter((line) => /(?:https?|blob|file):.*:\d+:\d+/.test(line))
        .slice(0, 4)
        .map((line) => line.trim().replace(/^at /, ""))
    },
    { capture: true, passive: true, signal: controller.signal },
  )
  const label = (el: Element | null) =>
    el
      ? {
          tag: el.localName,
          id: el.id || undefined,
          slot: el.getAttribute("data-slot") ?? undefined,
          name:
            el.getAttribute("aria-label") || (el !== document.body && el.textContent?.trim().slice(0, 60)) || undefined,
        }
      : null
  return {
    stop: () => controller.abort(),
    result: () => {
      const after = document.activeElement
      if (before === after) return null
      const stack = focused === after ? callers : []
      return {
        focusChange: {
          during: "pointer path",
          before: label(before),
          after: label(after),
          cause: stack.length ? "page script" : "unattributed",
          ...(stack.length ? { caller: stack[0], stack } : {}),
        },
      }
    },
  }
}

/** Scroll the first ancestor that supports the requested axis, crossing shadow boundaries. */
export function scrollNearest(el: Element, { dx, dy }: { dx: number; dy: number }) {
  let container: Element | null = el
  while (container) {
    const style = getComputedStyle(container)
    if (
      (dy && /^(auto|scroll|overlay)$/.test(style.overflowY) && container.scrollHeight > container.clientHeight) ||
      (dx && /^(auto|scroll|overlay)$/.test(style.overflowX) && container.scrollWidth > container.clientWidth)
    )
      break
    const root = container.getRootNode()
    container = container.assignedSlot ?? container.parentElement ?? (root instanceof ShadowRoot ? root.host : null)
  }
  container ??= document.scrollingElement!
  const root = container.getRootNode() as Document | ShadowRoot
  const selectorFor = (node: Element): string => {
    if (node === document.documentElement) return ":root"
    const identifies = (selector: string, el: Element) => {
      const matches = root.querySelectorAll(selector)
      return matches.length === 1 && matches[0] === el
    }
    const landmarks = (el: Element) => {
      const names = el.id ? ["#" + CSS.escape(el.id)] : []
      for (const attr of ["data-slot", "data-variant", "data-testid", "aria-label", "aria-labelledby"]) {
        const value = el.getAttribute(attr)
        if (value) names.push("[" + attr + "=" + CSS.escape(value) + "]")
      }
      return names
    }
    const own = landmarks(node)
    // A scrolling viewport often exposes its own boolean data attribute.
    const markers = node
      .getAttributeNames()
      .filter((name) => name.startsWith("data-") && node.getAttribute(name) === "")
    const names = [...own, ...markers.map((name) => "[" + CSS.escape(name) + "]")]
    for (const name of names) if (identifies(name, node)) return name

    // Prefer an authored landmark over a generated ordinal ID or a coincidentally unique wrapper chain.
    let anchor = ""
    let semanticAnchor = ""
    let ordinalAnchor = ""
    for (let parent = node.parentElement; parent && !anchor; parent = parent.parentElement) {
      for (const name of landmarks(parent)) {
        if (!identifies(name, parent)) continue
        if (name.startsWith("#") && /(?:^|[-_:])\d+(?:$|[-_:])/.test(parent.id)) ordinalAnchor ||= name
        else {
          anchor = name
          break
        }
      }
      if (
        !semanticAnchor &&
        parent.matches("nav, main, aside, form, section, article, header, footer") &&
        identifies(parent.localName, parent)
      ) {
        semanticAnchor = parent.localName
      }
    }
    anchor ||= semanticAnchor || ordinalAnchor
    const prefix = anchor ? anchor + " " : ""
    const tag = CSS.escape(node.localName)
    for (const name of [...names, tag]) if (identifies(prefix + name, node)) return prefix + name
    // An anonymous scroller can still be identified by a named direct child.
    for (const child of node.children) {
      for (const name of landmarks(child)) {
        const selector = prefix + tag + ":has(> " + name + ")"
        if (identifies(selector, node)) return selector
      }
    }

    for (const name of node.classList) {
      const selector = prefix + "." + CSS.escape(name)
      if (identifies(selector, node)) return selector
    }
    const parts: string[] = []
    for (let ancestor: Element | null = node; ancestor; ancestor = ancestor.parentElement) {
      if (anchor && ancestor.matches(anchor)) break
      const part =
        landmarks(ancestor)[0] ??
        (ancestor.classList[0] ? "." + CSS.escape(ancestor.classList[0]) : CSS.escape(ancestor.localName))
      parts.unshift(part)
      if (identifies(prefix + parts.join(" > "), node)) return prefix + parts.join(" > ")
      if (ancestor.parentNode && Array.from(ancestor.parentNode.children).filter((el) => el.matches(part)).length > 1) {
        const siblings = Array.from(ancestor.parentNode.children).filter(
          (el) => el.localName === ancestor!.localName && el.namespaceURI === ancestor!.namespaceURI,
        )
        parts[0] = CSS.escape(ancestor.localName) + ":nth-of-type(" + (siblings.indexOf(ancestor) + 1) + ")"
      }
    }
    return (anchor ? anchor + " > " : "") + parts.join(" > ")
  }
  const selector = selectorFor(container)
  const before = [container.scrollLeft, container.scrollTop]
  container.scrollBy({ left: dx, top: dy, behavior: "instant" })
  return {
    container: container.id || container.getAttribute("data-slot") || container.localName,
    selector,
    before,
    after: [container.scrollLeft, container.scrollTop],
  }
}
