import type { ElementHandle, Page } from "playwright-core"
import { z } from "zod"
import { bridgeAct, failedOutcome, type Step as BridgeStep } from "../page/bridge.ts"
import { scrollNearest, trackPathFocus, visibleRegion } from "../page/scripts.ts"
import { ensureReachable, resolve, Target, WireTarget } from "../page/targets.ts"
import { conciseError, errorMessage, ToolError } from "../util/errors.ts"
import { DeadlineError, monotonic, sleep, withDeadline } from "../util/time.ts"

export const Step = z
  .object({
    ref: z.string(),
    action: z.string(),
    args: z.array(z.unknown()).default([]),
  })
  .strict()

const Idle = z.object({ kind: z.literal("idle") }).strict()
const Pointer = z.object({ kind: z.enum(["hover", "focus"]), target: Target }).strict()
const Click = z
  .object({ kind: z.literal("click"), target: Target, hold_ms: z.number().int().min(0).max(3000).default(65) })
  .strict()
const Drag = z.object({ kind: z.literal("drag"), target: Target, dx: z.number().int(), dy: z.number().int() }).strict()
const Key = z.object({ kind: z.literal("key"), key: z.string() }).strict()
const TypeText = z
  .object({
    kind: z.literal("type"),
    text: z.string().min(1).max(500),
    delay_ms: z.number().int().min(0).max(100).default(0),
  })
  .strict()
const Scroll = z
  .object({
    kind: z.literal("scroll"),
    dy: z.number().int(),
    dx: z.number().int().default(0),
    target: Target.optional(),
    container: z.literal("nearest").optional(),
  })
  .strict()
const Move = z.object({ kind: z.literal("move"), x: z.number().int(), y: z.number().int() }).strict()
const PathPoint = z.object({ x: z.number(), y: z.number() }).strict()
const PointerPath = z
  .object({
    kind: z.literal("path"),
    points: z.array(PathPoint).min(2).max(16),
    duration_ms: z.number().int().min(50).max(4000).default(600),
    target: Target.optional(),
  })
  .strict()
const Act = z.object({ kind: z.literal("act"), steps: z.array(Step).min(1).max(30) }).strict()

const inputs = [Idle, Pointer, Click, Drag, Key, TypeText, Scroll, Move, PointerPath, Act] as const
export const InputAction = z.discriminatedUnion("kind", inputs)

const InputStep = z.object({ action: InputAction, delay_ms: z.number().int().min(0).max(4000).default(0) }).strict()
const Sequence = z.object({ kind: z.literal("sequence"), steps: z.array(InputStep).min(1).max(12) }).strict()

export const Action = z.discriminatedUnion("kind", [...inputs, Sequence])

const actionKinds = Action.options.flatMap(({ shape: { kind } }) => ("options" in kind ? kind.options : [kind.value]))

export const WireAction = z.strictObject({
  kind: z.enum(actionKinds),
  target: WireTarget.optional(),
  hold_ms: Click.shape.hold_ms.unwrap().optional(),
  dx: Drag.shape.dx.optional(),
  dy: Drag.shape.dy.optional(),
  key: Key.shape.key.optional(),
  text: TypeText.shape.text.optional(),
  delay_ms: TypeText.shape.delay_ms.unwrap().optional(),
  container: Scroll.shape.container,
  x: Move.shape.x.optional(),
  y: Move.shape.y.optional(),
  points: PointerPath.shape.points.optional(),
  duration_ms: PointerPath.shape.duration_ms.unwrap().optional(),
  steps: z.array(z.looseObject({})).optional().describe("act {ref,action,args?} or sequence {action,delay_ms?}."),
})

export type InputAction = z.output<typeof InputAction>
export type Action = z.output<typeof Action>
export type SequenceAction = z.output<typeof Sequence>
export type PathAction = z.output<typeof PointerPath>

export function actionTarget(action: Action): Target | undefined {
  return "target" in action ? action.target : undefined
}

export async function interact(page: Page, action: InputAction, target: ElementHandle | null): Promise<unknown> {
  switch (action.kind) {
    case "idle":
      return null
    case "hover":
    case "focus":
      await ensureReachable(target!)
      if (action.kind === "hover") await target!.hover()
      else await target!.focus()
      return null
    case "click":
      await ensureReachable(target!)
      await target!.click({ delay: action.hold_ms })
      return null
    case "drag": {
      await ensureReachable(target!)
      await target!.hover()
      const box = await target!.boundingBox()
      if (!box) throw new ToolError("Drag target left the viewport.")
      const x = box.x + box.width / 2
      const y = box.y + box.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      try {
        await page.mouse.move(x + action.dx, y + action.dy, { steps: 12 })
      } finally {
        await page.mouse.up()
      }
      return null
    }
    case "move":
      await page.mouse.move(action.x, action.y)
      return null
    case "path":
      return tracePointerPath(page, action, target)
    case "key":
      await page.keyboard.press(action.key)
      return null
    case "type":
      await page.keyboard.type(action.text, { delay: action.delay_ms })
      return null
    case "scroll":
      if (action.container) {
        if (!target) throw new ToolError("container='nearest' requires a scroll target.")
        return target.evaluate(scrollNearest, { dx: action.dx, dy: action.dy })
      }
      if (target) await target.hover()
      await page.mouse.wheel(action.dx, action.dy)
      return null
    case "act":
      return bridgeAct(page, action.steps as BridgeStep[])
  }
}

async function tracePointerPath(page: Page, action: PathAction, target: ElementHandle | null) {
  let points = action.points.map(({ x, y }) => [x, y] as [number, number])
  const viewport = page.viewportSize()
  if (!viewport) throw new ToolError("Pointer paths require a known viewport size.")
  if (target) {
    let box = await target.evaluate(visibleRegion)
    if (box.x >= viewport.width || box.y >= viewport.height || box.x + box.width <= 0 || box.y + box.height <= 0) {
      await target.scrollIntoViewIfNeeded()
      box = await target.evaluate(visibleRegion)
    }
    const left = Math.max(0, box.x)
    const top = Math.max(0, box.y)
    const right = Math.min(viewport.width, box.x + box.width)
    const bottom = Math.min(viewport.height, box.y + box.height)
    if (right <= left || bottom <= top) throw new ToolError("Pointer path target has no visible bounds.")
    points = points.map(([x, y]) => [left + x * (right - left), top + y * (bottom - top)])
  }
  if (points.some(([x, y]) => !(x >= 0 && x < viewport.width && y >= 0 && y < viewport.height))) {
    throw new ToolError("All pointer path waypoints must be inside the viewport.")
  }
  const focus = await page.evaluateHandle(trackPathFocus)
  try {
    await page.mouse.move(...points[0])
    const segmentSeconds = action.duration_ms / 1000 / (points.length - 1)
    const ticks = Math.max(1, Math.ceil(segmentSeconds * 60))
    const start = monotonic()
    for (let segment = 0; segment < points.length - 1; segment++) {
      const [x0, y0] = points[segment]
      const [x1, y1] = points[segment + 1]
      for (let tick = 1; tick <= ticks; tick++) {
        const fraction = tick / ticks
        await sleep((start + (segment + fraction) * segmentSeconds - monotonic()) * 1000)
        await page.mouse.move(x0 + (x1 - x0) * fraction, y0 + (y1 - y0) * fraction)
      }
    }
    return await focus.evaluate((track) => track.result())
  } finally {
    await focus.evaluate((track) => track.stop()).catch(() => {})
    await focus.dispose()
  }
}

const SEQUENCE_WINDOW_MS = 12000

export async function runSequence(page: Page, action: SequenceAction, epochMs: number) {
  const steps: Record<string, unknown>[] = []
  const deadline = monotonic() * 1000 + SEQUENCE_WINDOW_MS
  const timestamp = async () => {
    try {
      const now = await page.evaluate(() => performance.timeOrigin + performance.now())
      return Math.round((now - epochMs) * 1000) / 1000
    } catch {
      return null
    }
  }
  for (const [index, step] of action.steps.entries()) {
    const row: Record<string, unknown> = { index, kind: step.action.kind, delayMs: step.delay_ms }
    steps.push(row)
    let target: ElementHandle | null = null
    try {
      const run = async () => {
        await sleep(step.delay_ms)
        row.startedMs = await timestamp()
        const stepTarget = "target" in step.action ? step.action.target : undefined
        if (stepTarget) target = await resolve(page, stepTarget)
        return interact(page, step.action, target)
      }
      const outcome = await withDeadline(
        run(),
        deadline - monotonic() * 1000,
        "Sequence exceeded its 12 second input window.",
      )
      row.result = outcome ?? null
      row.ok = !failedOutcome(outcome)
    } catch (error) {
      row.ok = false
      row.error = error instanceof DeadlineError ? errorMessage(error) : conciseError(error)
    } finally {
      await (target as ElementHandle | null)?.dispose().catch(() => {})
    }
    row.endedMs = await timestamp()
    if (!row.ok) return { ok: false, steps, failedStep: index }
  }
  return { ok: true, steps }
}
