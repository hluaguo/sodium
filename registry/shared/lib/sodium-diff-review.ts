import { createChange, definePrimitive, type ChangeDetails } from "@ui-sdk/core"

export type DiffLine = { type: "add" | "del" | "ctx"; text: string }
export type DiffHunk = { id: string; header?: string; lines: DiffLine[] }
export type DiffFile = { path: string; hunks: DiffHunk[] }
export type HunkDecision = "kept" | "discarded"
export type DiffDecisions = Record<string, HunkDecision>
export type DiffReviewReason = "keep" | "discard" | "reset" | "keep-all"
type DiffReviewOptions = {
  files?: DiffFile[]
  value?: DiffDecisions
  defaultValue?: DiffDecisions
  onValueChange?: (value: DiffDecisions, details: ChangeDetails<DiffReviewReason>) => void
}

/** Line totals for the changes that will apply: undecided and kept hunks count, discarded ones don't. */
export function diffStats(files: DiffFile[], decisions: DiffDecisions) {
  let additions = 0
  let deletions = 0
  let pending = 0
  let changed = 0
  for (const file of files) {
    let applies = false
    for (const hunk of file.hunks) {
      if (!decisions[hunk.id]) pending++
      if (decisions[hunk.id] === "discarded") continue
      applies = true
      for (const line of hunk.lines) {
        if (line.type === "add") additions++
        else if (line.type === "del") deletions++
      }
    }
    if (applies) changed++
  }
  return { additions, deletions, pending, changed }
}

/**
 * Per-hunk review of proposed changes. `value` maps hunk ids to "kept" or
 * "discarded"; a hunk without a decision is still pending.
 */
export const diffReviewPrimitive = definePrimitive({
  name: "diff-review",
  options: { files: "value", value: "value", defaultValue: "value", onValueChange: "callback" },
  controlled: ["value"],
  state: (options: DiffReviewOptions) => ({ value: options.value ?? options.defaultValue ?? {} }),
  sync: (options) => (options.value === undefined ? {} : { value: options.value }),
  api: (context) => {
    const change = createChange(context)
    const hunks = () =>
      (context.options().files ?? []).flatMap((file) => file.hunks.map((hunk, index) => ({ file, hunk, index })))
    const label = (entry: ReturnType<typeof hunks>[number]) => `${entry.file.path} #${entry.index + 1}`
    const resolve = (ref: string) => {
      const all = hunks()
      const match = all.find((entry) => entry.hunk.id === ref || label(entry) === ref)
      if (match) return match.hunk.id
      throw new Error(`No hunk "${ref}". Hunks: ${all.map(label).join(", ")}.`)
    }
    const decide = (ref: string, decision: HunkDecision | undefined, reason: DiffReviewReason, event?: Event) => {
      const id = resolve(ref)
      const next = { ...context.store.get().value }
      if (decision) next[id] = decision
      else delete next[id]
      return change("value", next, { reason, event })
    }
    return {
      items: () =>
        hunks().map((entry) => ({
          value: entry.hunk.id,
          label: label(entry),
          decision: context.store.get().value[entry.hunk.id] ?? "pending",
        })),
      keepHunk: (hunk: string, event?: Event) => decide(hunk, "kept", "keep", event),
      discardHunk: (hunk: string, event?: Event) => decide(hunk, "discarded", "discard", event),
      resetHunk: (hunk: string, event?: Event) => decide(hunk, undefined, "reset", event),
      toggle: (hunk: string, decision: HunkDecision, event?: Event) =>
        context.store.get().value[hunk] === decision
          ? decide(hunk, undefined, "reset", event)
          : decide(hunk, decision, decision === "kept" ? "keep" : "discard", event),
      keepAll: (event?: Event) => {
        const value = context.store.get().value
        const next = { ...value }
        for (const { hunk } of hunks()) next[hunk.id] ??= "kept"
        return change("value", next, { reason: "keep-all", event })
      },
    }
  },
  agent: { actions: ["keepHunk", "discardHunk", "resetHunk", "keepAll"], items: (api) => api.items() },
  slots: (slot) => ({
    root: slot<{}, { value: DiffDecisions }>({
      state: (state) => ({ value: state.value }),
    }),
    hunk: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({ "data-decision": state.value[part.key] ?? "pending" }),
    }),
    keep: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({ type: "button", "aria-pressed": String(state.value[part.key] === "kept") }),
      press: ({ api, key }, event) => {
        api.toggle(key, "kept", event)
      },
    }),
    discard: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({ type: "button", "aria-pressed": String(state.value[part.key] === "discarded") }),
      press: ({ api, key }, event) => {
        api.toggle(key, "discarded", event)
      },
    }),
    keepAll: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }, event) => {
        api.keepAll(event)
      },
    }),
  }),
})
