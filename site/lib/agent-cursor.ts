import type { AgentComponent } from "@ui-sdk/solid/agent"
import { agent } from "../agent"
import { prefersReducedMotion } from "./motion"

/**
 * A visible stand-in for the agent: a cursor that glides to each component a
 * step targets, shows the typed call, clicks, and runs it through the real bridge.
 * Also supports hover-highlighting any component ref from the snapshot view.
 */

export type Step = { ref: string; action: string; args?: unknown[] }
export type ActResponse = Awaited<ReturnType<typeof agent.act>>

const TOP_CLEARANCE = 72
const BOTTOM_CLEARANCE = 24
const normalize = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ").trim()

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve()
  if (signal?.aborted) return Promise.reject(signal.reason ?? new DOMException("Aborted", "AbortError"))
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      reject(signal?.reason ?? new DOMException("Aborted", "AbortError"))
    }
    signal?.addEventListener("abort", onAbort, { once: true })
  })
}

/** Waits until window scrolling and the element's viewport rect have actually settled. */
function waitForScrollSettled(el: HTMLElement, signal?: AbortSignal, maxMs = 900): Promise<void> {
  if (signal?.aborted) return Promise.reject(signal.reason ?? new DOMException("Aborted", "AbortError"))
  return new Promise((resolve, reject) => {
    let settledFrames = 0
    let lastScrollY = window.scrollY
    let lastTop = Math.round(el.getBoundingClientRect().top)
    let rafId = 0
    const started = performance.now()

    const cleanup = () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener("scrollend", onScrollEnd)
      signal?.removeEventListener("abort", onAbort)
    }
    const done = () => {
      cleanup()
      resolve()
    }
    const onAbort = () => {
      cleanup()
      reject(signal?.reason ?? new DOMException("Aborted", "AbortError"))
    }
    const onScrollEnd = () => {
      // One more frame ensures layout/paint reflects the final scroll offset.
      rafId = requestAnimationFrame(done)
    }
    const tick = () => {
      const y = window.scrollY
      const top = Math.round(el.getBoundingClientRect().top)
      if (y === lastScrollY && top === lastTop) {
        settledFrames++
      } else {
        settledFrames = 0
        lastScrollY = y
        lastTop = top
      }
      if (settledFrames >= 3 || performance.now() - started >= maxMs) {
        done()
        return
      }
      rafId = requestAnimationFrame(tick)
    }

    window.addEventListener("scrollend", onScrollEnd, { once: true })
    signal?.addEventListener("abort", onAbort, { once: true })
    rafId = requestAnimationFrame(tick)
  })
}

async function scrollTargetIntoView(el: HTMLElement, signal?: AbortSignal) {
  const rect = el.getBoundingClientRect()
  if (rect.top >= TOP_CLEARANCE && rect.bottom <= innerHeight - BOTTOM_CLEARANCE) return

  const behavior: ScrollBehavior = prefersReducedMotion() ? "auto" : "smooth"
  const delta =
    rect.top < TOP_CLEARANCE ? rect.top - (TOP_CLEARANCE + 32) : rect.bottom - (innerHeight - (BOTTOM_CLEARANCE + 40))

  const nextY = Math.max(0, Math.round(window.scrollY + delta))
  if (Math.abs(nextY - window.scrollY) > 1) {
    window.scrollTo({ top: nextY, behavior })
    await waitForScrollSettled(el, signal)
  }

  // Fallback if the target lives inside a nested scrollable container.
  const after = el.getBoundingClientRect()
  if (after.top < TOP_CLEARANCE || after.bottom > innerHeight - BOTTOM_CLEARANCE) {
    el.scrollIntoView({ block: "nearest", behavior })
    await waitForScrollSettled(el, signal)
  }
}

export function formatCall(action: string, args?: unknown[]): string {
  const list = (args ?? []).map((a) => JSON.stringify(a)).join(", ")
  const text = `${action}(${list})`
  return text.length > 32 ? `${text.slice(0, 31)}…` : text
}

let cursor: HTMLElement | null = null
let cursorLabel: HTMLElement | null = null
let focus: HTMLElement | null = null
let hideTimer: ReturnType<typeof setTimeout> | undefined
let activeRun = false
let trackedEl: HTMLElement | null = null
let trackCursor = false
let trackRaf = 0
let lastRectKey = ""

function cursorCoords(box: DOMRect) {
  return {
    x: Math.round(box.left + Math.min(box.width * 0.6, box.width - 8)),
    y: Math.round(box.top + box.height * 0.62),
  }
}

function positionFocus(el: HTMLElement, snap = false) {
  ensureOverlay()
  const box = el.getBoundingClientRect()
  if (snap) focus!.style.transition = "none"
  focus!.style.translate = `${Math.round(box.left - 4)}px ${Math.round(box.top - 4)}px`
  focus!.style.width = `${Math.round(box.width + 8)}px`
  focus!.style.height = `${Math.round(box.height + 8)}px`
  if (snap) {
    void focus!.offsetWidth
    focus!.style.transition = ""
  }
  return box
}

function positionCursor(box: DOMRect, snap = false) {
  ensureOverlay()
  const { x, y } = cursorCoords(box)
  if (snap) cursor!.style.transition = "none"
  cursor!.style.translate = `${x}px ${y}px`
  if (snap) {
    void cursor!.offsetWidth
    cursor!.style.transition = ""
  }
}

function syncTracked(force = false) {
  if (!trackedEl || !focus?.hasAttribute("data-visible")) {
    stopTracking()
    return
  }
  if (!trackedEl.isConnected || trackedEl.getClientRects().length === 0) {
    clearOverlay()
    return
  }
  const box = trackedEl.getBoundingClientRect()
  const key = `${Math.round(box.left)},${Math.round(box.top)},${Math.round(box.width)},${Math.round(box.height)}`
  if (force || key !== lastRectKey) {
    lastRectKey = key
    positionFocus(trackedEl, true)
    if (trackCursor && cursor?.hasAttribute("data-visible")) {
      positionCursor(box, true)
    }
  }
}

function startTracking(el: HTMLElement, withCursor: boolean) {
  trackedEl = el
  trackCursor = withCursor
  const box = el.getBoundingClientRect()
  lastRectKey = `${Math.round(box.left)},${Math.round(box.top)},${Math.round(box.width)},${Math.round(box.height)}`
  cancelAnimationFrame(trackRaf)
  const loop = () => {
    if (!trackedEl || !focus?.hasAttribute("data-visible")) {
      trackRaf = 0
      return
    }
    syncTracked(false)
    trackRaf = requestAnimationFrame(loop)
  }
  trackRaf = requestAnimationFrame(loop)
}

function stopTracking() {
  trackedEl = null
  trackCursor = false
  lastRectKey = ""
  cancelAnimationFrame(trackRaf)
  trackRaf = 0
}

function ensureOverlay() {
  if (cursor && focus) return
  cursor = document.createElement("div")
  cursor.className = "agent-cursor"
  cursor.setAttribute("aria-hidden", "true")
  cursor.innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 2.5 20 11l-7.2 1.8L9.6 20z"/></svg><span>Agent</span>`
  cursorLabel = cursor.querySelector("span")
  focus = document.createElement("div")
  focus.className = "agent-focus"
  focus.setAttribute("aria-hidden", "true")
  document.body.append(focus, cursor)
  window.addEventListener("scroll", () => syncTracked(false), { passive: true, capture: true })
  window.addEventListener("resize", () => syncTracked(true), { passive: true })
}

function nameOf(el: HTMLElement): string {
  const label = el.getAttribute("aria-label")
  if (label) return normalize(label)
  const labelledby = el.getAttribute("aria-labelledby")
  if (labelledby) {
    const text = labelledby
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent)
      .join(" ")
    if (normalize(text)) return normalize(text)
  }
  const labels = (el as HTMLInputElement).labels
  if (labels?.length) return normalize(labels[0].textContent)
  const wrapping = el.closest("label")
  if (wrapping) return normalize(wrapping.textContent)
  return normalize(el.textContent)
}

/** Finds the element a step's ref names: a label like "Region", or a snapshot ref like "c3". */
export function findTarget(ref: string, scope?: HTMLElement | null): HTMLElement | null {
  let name = ref
  if (/^c\d+$/.test(ref)) {
    const entry = agent.snapshot().find((e: AgentComponent) => e.ref === ref)
    if (entry?.label) name = entry.label
  }
  const wanted = normalize(name).toLowerCase()
  const root: ParentNode = scope ?? document
  const candidates = [...root.querySelectorAll<HTMLElement>("[data-slot], [aria-label]")].filter(
    (el) => !el.closest("[data-agent-hidden]") && el.getClientRects().length > 0,
  )
  const interactive = (el: HTMLElement) => el.matches("button, input, textarea, [role], [tabindex]")
  const exact = candidates.filter((el) => nameOf(el).toLowerCase() === wanted)
  const loose = exact.length ? exact : candidates.filter((el) => nameOf(el).toLowerCase().startsWith(wanted))
  return loose.find(interactive) ?? loose[0] ?? null
}

/** Highlights a live target element (e.g., when hovering a row in the Snapshot view). */
export function highlightTarget(ref: string | null, scope?: HTMLElement | null) {
  if (activeRun) return
  if (!ref) {
    stopTracking()
    focus?.removeAttribute("data-visible")
    focus?.removeAttribute("data-status")
    return
  }
  const target = findTarget(ref, scope)
  if (!target) {
    stopTracking()
    focus?.removeAttribute("data-visible")
    return
  }
  clearTimeout(hideTimer)
  const wasHidden = !focus?.hasAttribute("data-visible")
  positionFocus(target, wasHidden)
  focus!.removeAttribute("data-status")
  focus!.dataset.visible = ""
  startTracking(target, false)
}

export function clearOverlay() {
  clearTimeout(hideTimer)
  stopTracking()
  cursor?.removeAttribute("data-visible")
  cursor?.removeAttribute("data-click")
  focus?.removeAttribute("data-visible")
  focus?.removeAttribute("data-status")
}

async function moveTo(el: HTMLElement, label: string, signal?: AbortSignal) {
  ensureOverlay()
  clearTimeout(hideTimer)
  const rect = el.getBoundingClientRect()
  const needsScroll = rect.top < TOP_CLEARANCE || rect.bottom > innerHeight - BOTTOM_CLEARANCE
  if (needsScroll) {
    // Hide stale indicator while scrolling so it never floats detached during smooth scroll.
    stopTracking()
    cursor!.removeAttribute("data-visible")
    focus!.removeAttribute("data-visible")
    await scrollTargetIntoView(el, signal)
    signal?.throwIfAborted()
  } else {
    stopTracking()
  }

  const wasFocusHidden = !focus!.hasAttribute("data-visible")
  const wasCursorHidden = !cursor!.hasAttribute("data-visible")
  const box = positionFocus(el, wasFocusHidden)
  focus!.dataset.visible = ""
  startTracking(el, false)

  if (cursorLabel) cursorLabel.textContent = label
  if (wasCursorHidden) {
    // Enter from slightly below the target rather than flying across the whole viewport.
    const { x, y } = cursorCoords(box)
    cursor!.style.transition = "none"
    cursor!.style.translate = `${x}px ${Math.min(innerHeight - 16, y + 48)}px`
    void cursor!.offsetWidth
    cursor!.style.transition = ""
  }
  cursor!.dataset.visible = ""
  positionCursor(box, false)

  await wait(prefersReducedMotion() ? 0 : 300, signal)
  // Snap once glide completes and lock onto the target across any subsequent layout/scroll shifts.
  const landedBox = positionFocus(el, true)
  positionCursor(landedBox, true)
  startTracking(el, true)

  cursor!.removeAttribute("data-click")
  void cursor!.offsetWidth
  cursor!.dataset.click = ""
  await wait(prefersReducedMotion() ? 0 : 120, signal)
}

function hideSoon() {
  clearTimeout(hideTimer)
  hideTimer = setTimeout(() => {
    stopTracking()
    cursor?.removeAttribute("data-visible")
    focus?.removeAttribute("data-visible")
  }, 1200)
}

/** Runs one step with the cursor: glide, show typed call, click, act. */
export async function actStep(step: Step, signal?: AbortSignal, scope?: HTMLElement | null): Promise<ActResponse> {
  signal?.throwIfAborted()
  activeRun = true
  try {
    const target = findTarget(step.ref, scope)
    if (target) await moveTo(target, formatCall(step.action, step.args), signal)
    signal?.throwIfAborted()
    const response = await agent.act(
      { steps: [{ ref: step.ref, action: step.action, args: step.args ?? [] }] },
      { signal },
    )
    syncTracked(true)
    if (focus) focus.dataset.status = response.ok ? "ok" : "fail"
    await wait(prefersReducedMotion() ? 60 : 220, signal)
    return response
  } catch (error) {
    if (signal?.aborted) clearOverlay()
    throw error
  } finally {
    activeRun = false
    focus?.removeAttribute("data-status")
    hideSoon()
  }
}

/** Runs steps one at a time with the cursor, stopping at the first failure. */
export async function actSteps(
  steps: Step[],
  signal?: AbortSignal,
  scope?: HTMLElement | null,
): Promise<ActResponse[]> {
  const responses: ActResponse[] = []
  for (const step of steps) {
    const response = await actStep(step, signal, scope)
    responses.push(response)
    if (!response.ok) break
  }
  return responses
}
