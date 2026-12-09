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
    components: (window.sodiumAgent?.snapshot() ?? null) as BridgeEntry[] | null,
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
