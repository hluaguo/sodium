/**
 * Targets name one element: by ARIA role and accessible name, by CSS selector, or by a live ui-sdk ref.
 * A plain string is shorthand for a mounted bridge ref when the page has one, and a CSS selector otherwise.
 */
import type { ElementHandle, Locator, Page } from "playwright-core"
import { z } from "zod"
import { ToolError } from "../util/errors.ts"
import { sleep } from "../util/time.ts"
import { blockedReason, nextFrames, settle } from "./scripts.ts"

const ValueTarget = z
  .object({
    by: z.enum(["css", "ref"]),
    value: z.string(),
  })
  .strict()
  .describe("A unique CSS selector or a live ui-sdk ref exposed by the development page.")

const RoleTarget = z
  .object({
    by: z.literal("role"),
    role: z.string().min(1),
    name: z.string(),
    scope: z.string().min(1).optional().describe("Unique CSS selector for a containing element."),
  })
  .strict()
  .describe("A unique element with this ARIA role and exact, case-sensitive accessible name.")

const ObjectTarget = z.discriminatedUnion("by", [ValueTarget, RoleTarget])

export const Target = z.union([
  ObjectTarget,
  z
    .string()
    .min(1)
    .describe('Shorthand: a live ui-sdk ref such as "c12" when one is mounted, otherwise a unique CSS selector.'),
])

export type ObjectTarget = z.output<typeof ObjectTarget>
export type RoleTarget = z.output<typeof RoleTarget>
export type Target = z.output<typeof Target>

/** Expand the string shorthand against the live page. */
export async function normalizeTarget(page: Page, target: Target): Promise<ObjectTarget> {
  if (typeof target !== "string") return target
  const mounted = await page.evaluate((ref) => !!window.sodiumElementOf?.(ref)?.isConnected, target)
  return { by: mounted ? "ref" : "css", value: target }
}

export async function roleRoot(page: Page, scope: string | undefined): Promise<Page | Locator> {
  if (scope === undefined) return page
  const container = page.locator(`css=${scope}`)
  const count = await container.count()
  if (count !== 1) throw new ToolError(`Expected one CSS scope, found ${count} for '${scope}'.`)
  return container
}

/** Resolve a target that must exist now. Role lookups are strict and wait up to the page's timeout. */
export async function resolve(page: Page, target: Target): Promise<ElementHandle> {
  const resolved = await normalizeTarget(page, target)
  if (resolved.by === "role") {
    // Strict lookup pins the same element for both the recorder and the physical input.
    const root = await roleRoot(page, resolved.scope)
    return await root
      .getByRole(resolved.role as Parameters<Page["getByRole"]>[0], { name: resolved.name, exact: true })
      .elementHandle()
  }
  const handle = await page.evaluateHandle(({ by, value }) => {
    if (by === "ref") {
      if (!window.sodiumElementOf) throw Error("Expose sodiumElementOf or use a role or CSS target")
      const element = window.sodiumElementOf(value)
      if (!element?.isConnected) throw Error("No mounted element for ref " + value)
      // ui-sdk can bind a toggle ref to the hidden form input immediately after its visible control.
      const control = element.previousElementSibling
      const role = control?.getAttribute("role")
      if (
        (role === "checkbox" || role === "switch") &&
        control!.getAttribute("data-slot") === role &&
        element.matches('input[type="checkbox"][aria-hidden="true"]') &&
        (element as HTMLElement).dataset.slot === role + "-input"
      ) {
        return control!
      }
      return element
    }
    const matches = document.querySelectorAll(value)
    if (matches.length !== 1) throw Error("Expected one CSS match, found " + matches.length + " for " + value)
    return matches[0]
  }, resolved)
  return handle.asElement()!
}

/** Resolve a target that may not exist yet, without waiting for it to appear. */
export async function present(page: Page, target: Target): Promise<ElementHandle | null> {
  const resolved = await normalizeTarget(page, target)
  if (resolved.by === "role") {
    const root = await roleRoot(page, resolved.scope)
    const count = await root
      .getByRole(resolved.role as Parameters<Page["getByRole"]>[0], { name: resolved.name, exact: true })
      .count()
    if (count === 0) return null
    if (count > 1) throw new ToolError(`Expected one ${resolved.role} named '${resolved.name}', found ${count}.`)
    return resolve(page, resolved)
  }
  if (resolved.by === "css") {
    const count = await page.evaluate((selector) => document.querySelectorAll(selector).length, resolved.value)
    if (count === 0) return null
    if (count > 1) throw new ToolError(`Expected one CSS match, found ${count} for ${resolved.value}`)
  } else {
    const mounted = await page.evaluate((ref) => !!window.sodiumElementOf?.(ref)?.isConnected, resolved.value)
    if (!mounted) return null
  }
  return resolve(page, resolved)
}

/** Fail fast when an open modal makes the target inert. Playwright would retry until its timeout. */
export async function ensureReachable(target: ElementHandle) {
  const deadline = performance.now() + 500
  let reason = await target.evaluate(blockedReason)
  while (reason && performance.now() < deadline) {
    await sleep(50)
    reason = await target.evaluate(blockedReason)
  }
  if (reason) throw new ToolError(reason)
}

/** Opt-in inspection of a disclosure or a role inside its uniquely named scope. */
export async function resolveInspection(page: Page, target: Target, expand: boolean) {
  if (!expand) return resolve(page, target)
  const scoped = typeof target === "object" && target.by === "role" && target.scope
  const anchor = await resolve(page, scoped ? { by: "css", value: scoped } : target)
  try {
    const opened = await anchor.evaluate((el: Element) => {
      let changed = false
      const details: HTMLDetailsElement[] = []
      for (let parent: Element | null = el; parent; parent = parent.parentElement) {
        if (parent instanceof HTMLDetailsElement && !parent.open) details.push(parent)
      }
      for (const disclosure of details.reverse()) {
        disclosure.open = true
        changed = true
      }
      const buttons = el.matches("button[aria-expanded]") ? [el] : el.querySelectorAll(":scope > button[aria-expanded]")
      if (buttons.length === 1 && buttons[0].getAttribute("aria-expanded") === "false") {
        ;(buttons[0] as HTMLButtonElement).click()
        changed = true
      }
      return changed
    })
    if (opened) {
      await nextFrames(page)
      await settle(page)
    }
  } finally {
    await anchor.dispose()
  }
  return resolve(page, target)
}
