import { elementOf } from "@ui-sdk/core/observe"
import { agent } from "../agent"
import { findTarget, type Step } from "./agent-cursor"
import { sleep, tokenMs, type CursorStatus, type StageCursor } from "./stage-cursor"

/**
 * Runs a demo's own agent steps over one scope (a catalog card, a block) with a
 * visible StageCursor: it glides to the control, clicks, then makes the real
 * bridge call. The catalog tour and the blocks page share it.
 */

export type AgentMark = "ok" | "fail" | "guard"

/** The call as the Agent panel writes it: `setValue("Name", "Atlas")`. */
export const callOf = (step: Step) =>
  `${step.action}(${[step.ref, ...(step.args ?? [])].map((a) => JSON.stringify(a)).join(", ")})`

/** Cursor labels stay short so neighbouring agents never cover each other's work. */
const clip = (text: string, max = 28) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

export function parseSteps(json: string | undefined): Step[] {
  try {
    const steps = JSON.parse(json ?? "[]")
    return Array.isArray(steps) ? steps : []
  } catch {
    return []
  }
}

/** The bridge ref for a label inside one scope, so equal labels elsewhere on the page never collide. */
export async function refIn(scope: HTMLElement, label: string) {
  const found = await agent.query({ text: label })
  if (Array.isArray(found)) {
    const inside = found.filter((entry) => {
      const el = entry.ref ? elementOf(entry.ref) : null
      return el && scope.contains(el)
    })
    // Prefer the exact name; query also matches labels that only contain it.
    const exact = inside.find((entry) => entry.label?.trim().toLowerCase() === label.trim().toLowerCase())
    const pick = exact ?? (inside.length === 1 ? inside[0] : undefined)
    if (pick?.ref) return pick.ref
  }
  return label
}

/**
 * Plays steps in order and stops at the first refusal. A refusal that asks for
 * a person is a guard, not a failure. The cursor label carries a clipped call;
 * `onStep` gets the full one for a status line.
 */
export async function runSteps(
  cursor: StageCursor,
  scope: HTMLElement,
  steps: Step[],
  signal: AbortSignal,
  onStep?: (call: string, step: Step) => void,
): Promise<AgentMark> {
  for (const step of steps) {
    // A stopped run says nothing more, even from a step that was about to start.
    signal.throwIfAborted()
    onStep?.(callOf(step), step)
    const target = findTarget(step.ref, scope)
    if (target) {
      await cursor.moveTo(target, clip(callOf(step)), signal)
      await cursor.click(signal)
    }
    const result = await agent.act({ steps: [{ ...step, ref: await refIn(scope, step.ref) }] }, { signal })
    signal.throwIfAborted()
    const guarded = !result.ok && /person|confirm/i.test(result.error?.message ?? "")
    const state: CursorStatus = result.ok ? "ok" : guarded ? "guard" : "fail"
    cursor.status(state)
    await sleep(tokenMs(scope, "--sd-duration-slow", 300), signal)
    cursor.status(null)
    if (!result.ok) return guarded ? "guard" : "fail"
  }
  return "ok"
}
