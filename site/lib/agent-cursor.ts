import type { AgentComponent } from "@ui-sdk/solid/agent"
import { agent } from "../agent"
import { prefersReducedMotion } from "./motion"

/**
 * A visible stand-in for the agent: a cursor that glides to each component a
 * step targets, clicks, and then runs the step through the real bridge.
 * The bridge itself needs none of this; it's here so people can watch.
 */

type Step = { ref: string; action: string; args?: unknown[] }
type ActResponse = Awaited<ReturnType<typeof agent.act>>

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const normalize = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ").trim()

let cursor: HTMLElement | null = null
let focus: HTMLElement | null = null
let hideTimer: ReturnType<typeof setTimeout> | undefined

function ensureOverlay() {
  if (cursor && focus) return
  cursor = document.createElement("div")
  cursor.className = "agent-cursor"
  cursor.setAttribute("aria-hidden", "true")
  cursor.innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 2.5 20 11l-7.2 1.8L9.6 20z"/></svg><span>Agent</span><i></i>`
  focus = document.createElement("div")
  focus.className = "agent-focus"
  focus.setAttribute("aria-hidden", "true")
  document.body.append(focus, cursor)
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
export function findTarget(ref: string): HTMLElement | null {
  let name = ref
  if (/^c\d+$/.test(ref)) {
    const entry = agent.snapshot().find((e: AgentComponent) => e.ref === ref)
    if (entry?.label) name = entry.label
  }
  const wanted = normalize(name)
  const candidates = [...document.querySelectorAll<HTMLElement>("[data-slot], [aria-label]")].filter(
    (el) => !el.closest("[data-agent-hidden]") && el.getClientRects().length > 0,
  )
  const interactive = (el: HTMLElement) => el.matches("button, input, textarea, [role], [tabindex]")
  const exact = candidates.filter((el) => nameOf(el) === wanted)
  const loose = exact.length ? exact : candidates.filter((el) => nameOf(el).startsWith(wanted))
  return loose.find(interactive) ?? loose[0] ?? null
}

async function moveTo(el: HTMLElement) {
  ensureOverlay()
  clearTimeout(hideTimer)
  const rect = el.getBoundingClientRect()
  if (rect.top < 60 || rect.bottom > innerHeight - 20) {
    el.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" })
    await wait(420)
  }
  const box = el.getBoundingClientRect()
  const x = box.left + Math.min(box.width * 0.6, box.width - 8)
  const y = box.top + box.height * 0.62
  cursor!.dataset.visible = ""
  cursor!.style.translate = `${x}px ${y}px`
  focus!.style.translate = `${box.left - 4}px ${box.top - 4}px`
  focus!.style.width = `${box.width + 8}px`
  focus!.style.height = `${box.height + 8}px`
  focus!.dataset.visible = ""
  await wait(prefersReducedMotion() ? 0 : 560)
  cursor!.removeAttribute("data-click")
  void cursor!.offsetWidth
  cursor!.dataset.click = ""
  await wait(160)
}

function hideSoon() {
  clearTimeout(hideTimer)
  hideTimer = setTimeout(() => {
    cursor?.removeAttribute("data-visible")
    focus?.removeAttribute("data-visible")
  }, 1400)
}

/** Runs one step with the cursor: glide, click, act. */
export async function actStep(step: Step): Promise<ActResponse> {
  const target = findTarget(step.ref)
  if (target) await moveTo(target)
  const response = await agent.act({ steps: [{ ref: step.ref, action: step.action, args: step.args ?? [] }] as never })
  if (focus) focus.dataset.status = response.ok ? "ok" : "fail"
  await wait(220)
  focus?.removeAttribute("data-status")
  hideSoon()
  return response
}

/** Runs steps one at a time with the cursor, stopping at the first failure. */
export async function actSteps(steps: Step[]): Promise<ActResponse[]> {
  const responses: ActResponse[] = []
  for (const step of steps) {
    const response = await actStep(step)
    responses.push(response)
    if (!response.ok) break
  }
  return responses
}
