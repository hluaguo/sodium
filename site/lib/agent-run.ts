import { elementOf } from "@ui-sdk/core/observe"
import { agent } from "../agent"
import { findTarget, type Step } from "./agent-cursor"
import { tokenMs } from "./motion"
import { sleep, type CursorStatus, type StageCursor } from "./stage-cursor"

export type AgentMark = "ok" | "fail" | "guard"

export const callOf = (step: Step) =>
  `${step.action}(${[step.ref, ...(step.args ?? [])].map((a) => JSON.stringify(a)).join(", ")})`

const clip = (text: string, max = 28) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

export function parseSteps(json: string | undefined): Step[] {
  try {
    const steps = JSON.parse(json ?? "[]")
    return Array.isArray(steps) ? steps : []
  } catch {
    return []
  }
}

export async function refIn(scope: HTMLElement, label: string) {
  const found = await agent.query({ text: label })
  if (Array.isArray(found)) {
    const inside = found.filter((entry) => {
      const el = entry.ref ? elementOf(entry.ref) : null
      return el && scope.contains(el)
    })
    const exact = inside.find((entry) => entry.label?.trim().toLowerCase() === label.trim().toLowerCase())
    const pick = exact ?? (inside.length === 1 ? inside[0] : undefined)
    if (pick?.ref) return pick.ref
  }
  return label
}

export async function runSteps(
  cursor: StageCursor,
  scope: HTMLElement,
  steps: Step[],
  signal: AbortSignal,
  onStep?: (call: string, step: Step) => void,
): Promise<AgentMark> {
  for (const step of steps) {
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
