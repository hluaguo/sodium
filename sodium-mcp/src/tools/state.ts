/** Reading and changing component state: snapshot, query and bridge steps. */
import { z } from "zod"
import { Step } from "../capture/actions.ts"
import { queryAccessibility } from "../page/accessibility.ts"
import {
  bridgeAct,
  bridgeQuery,
  componentCount,
  failedOutcome,
  hasBridge,
  pageSnapshot,
  stateDelta,
  tidyAct,
  type Step as BridgeStep,
} from "../page/bridge.ts"
import { currentUrl, readState, settle } from "../page/scripts.ts"
import { errorMessage, ToolError } from "../util/errors.ts"
import { isRecord } from "../util/json.ts"
import { defineTool } from "./define.ts"

export const snapshot = defineTool({
  name: "sodium_snapshot",
  title: "Read components",
  description:
    "Read live ui-sdk components, or ariaSnapshot on plain pages. Use its roles and names for capture targets.",
  input: z.object({}),
  annotations: { readOnlyHint: true, openWorldHint: false },
  async run(_, { session }) {
    return { value: await pageSnapshot(session.current()) }
  },
})

export const query = defineTool({
  name: "sodium_query",
  title: "Find controls",
  description:
    "Search by ARIA role and/or accessible name. Name matches a case-insensitive substring unless exact is true.\n" +
    "Scope to one container with an optional CSS selector. Unique matches include a capture target.\n" +
    "Use nextOffset for the next page. On ui-sdk pages, text, kind,\n" +
    "within and closed query the bridge; on plain pages text and kind are aliases for name and role.",
  input: z.object({
    text: z.string().optional(),
    within: z.string().optional(),
    kind: z.string().optional(),
    closed: z.boolean().default(false),
    offset: z.number().int().min(0).optional(),
    role: z.string().optional(),
    name: z.string().optional(),
    exact: z.boolean().default(false),
    scope: z.string().min(1).optional(),
  }),
  annotations: { readOnlyHint: true, openWorldHint: false },
  async run(args, { session }) {
    const page = session.current()
    const accessibility = args.role !== undefined || args.name !== undefined || args.exact || args.scope !== undefined
    if (accessibility || !(await hasBridge(page, "query"))) {
      if (args.within !== undefined || args.closed)
        throw new ToolError("within and closed require a ui-sdk bridge query.")
      if (
        (args.role !== undefined && args.kind !== undefined) ||
        (args.name !== undefined && args.text !== undefined)
      ) {
        throw new ToolError("Specify only one of role/kind and one of name/text.")
      }
      const role = args.role ?? args.kind
      const name = args.name ?? args.text
      if (role === undefined && name === undefined) throw new ToolError("Supply a role or accessible name to search.")
      try {
        return {
          value: await queryAccessibility(page, {
            role,
            name,
            exact: args.exact,
            offset: args.offset ?? 0,
            scope: args.scope,
          }),
        }
      } catch (error) {
        throw error instanceof ToolError ? error : new ToolError(errorMessage(error))
      }
    }
    const request: Record<string, unknown> = {}
    if (args.text !== undefined) request.text = args.text
    if (args.within !== undefined) request.within = args.within
    if (args.kind !== undefined) request.kind = args.kind
    if (args.offset !== undefined) request.from = args.offset
    if (args.closed) request.closed = true
    const value = await bridgeQuery(page, request)
    return { value, failed: isRecord(value) && "error" in value }
  },
})

export const act = defineTool({
  name: "sodium_act",
  title: "Run bridge steps",
  description:
    "Run ui-sdk bridge steps without recording, e.g. to open a dialog or pick a tab before sodium_inspect.\n" +
    "Steps are {ref, action, args}; ref is a live ref, label, row text or kind. Returns the bridge result\n" +
    "and stateDiff. settle_motion waits up to 2s for the resulting animations. Use sodium_capture to see motion.",
  input: z.object({
    steps: z.array(Step).min(1).max(30),
    settle_motion: z.boolean().default(true),
    snapshot: z.enum(["diff", "full", "none"]).default("diff"),
  }),
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  async run(args, { session }) {
    const page = session.current()
    if (!(await hasBridge(page, "act"))) {
      throw new ToolError("This page has no window.sodiumAgent bridge. Use sodium_capture with physical input.")
    }
    const before = args.snapshot !== "none" ? await readState(page) : null
    const initialUrl = await currentUrl(page)
    const outcome = await bridgeAct(page, args.steps as BridgeStep[])
    const report: Record<string, unknown> = { actionResult: tidyAct(outcome) }
    if (args.settle_motion && !(await settle(page))) report.unsettled = true
    if (args.snapshot !== "none") {
      const after = await readState(page)
      if (args.snapshot === "full") report.after = after
      else {
        report.componentCount = componentCount(after)
        report.stateDiff = stateDelta(before!, after)
      }
    }
    const finalUrl = await currentUrl(page)
    if (finalUrl !== initialUrl) report.url = finalUrl
    return { value: report, failed: failedOutcome(outcome) }
  },
})
