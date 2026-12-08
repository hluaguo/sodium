import { createChange, definePrimitive, dispatch, type ChangeDetails } from "@ui-sdk/core"

export type ArtifactBlockKind = "heading" | "paragraph" | "item"
export type ArtifactBlock = { id: string; text: string; kind?: ArtifactBlockKind }
export type ArtifactVersion = { id: string; label: string; blocks: ArtifactBlock[] }
export type ArtifactCheck = { id: string; label: string }
export type ArtifactDecision = "approved" | "changes-requested"
export type ArtifactDecisionDetails = {
  reason: "approve" | "request-changes"
  /** The version the decision is about. */
  version: ArtifactVersion
  /** Checklist items still open, which a change request asks to address. */
  open: ArtifactCheck[]
  event?: Event
}
export type ArtifactReviewReason = "select" | "check" | "uncheck"

export type ArtifactSegment = { type: "same" | "add" | "del"; text: string }
export type ArtifactRow = {
  id: string
  kind: ArtifactBlockKind
  change: "same" | "added" | "removed" | "changed"
  segments: ArtifactSegment[]
}

type ArtifactReviewOptions = {
  versions?: ArtifactVersion[]
  checklist?: ArtifactCheck[]
  version?: string
  defaultVersion?: string
  onVersionChange?: (version: string, details: ChangeDetails<"select">) => void
  checked?: string[]
  defaultChecked?: string[]
  onCheckedChange?: (checked: string[], details: ChangeDetails<"check" | "uncheck">) => void
  onDecision?: (decision: ArtifactDecision, details: ArtifactDecisionDetails) => void
}
type ArtifactReviewState = {
  version: string
  checked: string[]
  changes: boolean
  decision: ArtifactDecision | null
  decided: string | null
}

const words = (text: string) => text.match(/\s+|[^\s]+/g) ?? []

/** Word-level changes between two strings, merged into runs. */
export function diffWords(before: string, after: string): ArtifactSegment[] {
  const a = words(before)
  const b = words(after)
  if (before === after) return before ? [{ type: "same", text: before }] : []
  // A very large edited block should never stall the interface building a quadratic table.
  if (a.length * b.length > 4_000_000)
    return [
      ...(before ? [{ type: "del" as const, text: before }] : []),
      ...(after ? [{ type: "add" as const, text: after }] : []),
    ]
  // Longest common subsequence table, from the end so the walk reads forwards.
  const table = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i]![j] = a[i] === b[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!)
    }
  }
  const out: ArtifactSegment[] = []
  const push = (type: ArtifactSegment["type"], text: string) => {
    const last = out[out.length - 1]
    if (last?.type === type) last.text += text
    else out.push({ type, text })
  }
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push("same", a[i]!)
      i++
      j++
    } else if (table[i + 1]![j]! >= table[i]![j + 1]!) push("del", a[i++]!)
    else push("add", b[j++]!)
  }
  while (i < a.length) push("del", a[i++]!)
  while (j < b.length) push("add", b[j++]!)
  // Read each run of changes as one removal followed by one addition, rather
  // than words interleaved around the spaces they happen to share.
  const runs: ArtifactSegment[] = []
  let del = ""
  let add = ""
  const flush = () => {
    if (del) runs.push({ type: "del", text: del })
    if (add) runs.push({ type: "add", text: add })
    del = ""
    add = ""
  }
  for (let k = 0; k < out.length; k++) {
    const seg = out[k]!
    const between =
      seg.type === "same" &&
      !seg.text.trim() &&
      k > 0 &&
      k < out.length - 1 &&
      out[k - 1]!.type !== "same" &&
      out[k + 1]!.type !== "same"
    if (seg.type === "del") del += seg.text
    else if (seg.type === "add") add += seg.text
    else if (between) {
      del += seg.text
      add += seg.text
    } else {
      flush()
      runs.push({ ...seg })
    }
  }
  flush()
  return runs
}

/**
 * The blocks of `next`, each marked against `base`: added, changed (with
 * word changes) or the same. Removed blocks stay where they were.
 */
export function compareVersions(base: ArtifactVersion | undefined, next: ArtifactVersion): ArtifactRow[] {
  const kind = (block: ArtifactBlock) => block.kind ?? "paragraph"
  if (!base)
    return next.blocks.map((block) => ({
      id: block.id,
      kind: kind(block),
      change: "same",
      segments: [{ type: "same", text: block.text }],
    }))
  const nextIds = new Set(next.blocks.map((block) => block.id))
  const removedAfter = new Map<string | null, ArtifactBlock[]>()
  let anchor: string | null = null
  for (const block of base.blocks) {
    if (nextIds.has(block.id)) {
      anchor = block.id
      continue
    }
    removedAfter.set(anchor, [...(removedAfter.get(anchor) ?? []), block])
  }
  const removed = (id: string | null): ArtifactRow[] =>
    (removedAfter.get(id) ?? []).map((block) => ({
      id: block.id,
      kind: kind(block),
      change: "removed",
      segments: [{ type: "del", text: block.text }],
    }))
  const rows = removed(null)
  for (const block of next.blocks) {
    const before = base.blocks.find((item) => item.id === block.id)
    if (!before)
      rows.push({ id: block.id, kind: kind(block), change: "added", segments: [{ type: "add", text: block.text }] })
    else if (before.text === block.text)
      rows.push({ id: block.id, kind: kind(block), change: "same", segments: [{ type: "same", text: block.text }] })
    else rows.push({ id: block.id, kind: kind(block), change: "changed", segments: diffWords(before.text, block.text) })
    rows.push(...removed(block.id))
  }
  return rows
}

/** Words added and removed, and blocks touched, across a comparison. */
export function comparisonStats(rows: ArtifactRow[]) {
  let added = 0
  let removed = 0
  let blocks = 0
  for (const row of rows) {
    if (row.change !== "same") blocks++
    for (const seg of row.segments) {
      const count = seg.text.trim() ? seg.text.trim().split(/\s+/).length : 0
      if (seg.type === "add") added += count
      else if (seg.type === "del") removed += count
    }
  }
  return { added, removed, blocks }
}

/**
 * Review of a generated artifact across its versions. People and agents pick
 * a version to compare with the one before it, work through a checklist, and
 * approve it once every item holds, or send it back with the open items.
 */
export const artifactReviewPrimitive = definePrimitive({
  name: "artifact-review",
  options: {
    versions: "value",
    checklist: "value",
    version: "string",
    defaultVersion: "string",
    onVersionChange: "callback",
    checked: "value",
    defaultChecked: "value",
    onCheckedChange: "callback",
    onDecision: "callback",
  },
  controlled: ["version", "checked"],
  state: (options: ArtifactReviewOptions): ArtifactReviewState => ({
    version: options.version ?? options.defaultVersion ?? options.versions?.at(-1)?.id ?? "",
    checked: options.checked ?? options.defaultChecked ?? [],
    changes: true,
    decision: null,
    decided: null,
  }),
  sync: (options) => ({
    ...(options.version === undefined ? {} : { version: options.version }),
    ...(options.checked === undefined ? {} : { checked: options.checked }),
  }),
  api: (context) => {
    const change = createChange(context)
    const versions = () => context.options().versions ?? []
    const checklist = () => context.options().checklist ?? []
    const current = () => {
      const all = versions()
      return all.find((version) => version.id === context.store.get().version) ?? all.at(-1)
    }
    const open = () => {
      const decision = context.store.get().decision
      if (decision)
        throw new Error(`The review is ${decision === "approved" ? "approved" : "sent back"}. Reopen it first.`)
    }
    const resolveVersion = (ref: string | number) => {
      const all = versions()
      const text = String(ref).trim().toLowerCase()
      const match =
        all.find((version) => version.id.toLowerCase() === text || version.label.toLowerCase() === text) ??
        (/^\d+$/.test(text) ? all[Number(text) - 1] : undefined)
      if (match) return match
      throw new Error(`No version "${ref}". Versions: ${all.map((version) => version.label).join(", ")}.`)
    }
    const resolveCheck = (ref: string | number) => {
      const all = checklist()
      const text = String(ref).trim().toLowerCase()
      const match =
        all.find((item) => item.id.toLowerCase() === text || item.label.toLowerCase() === text) ??
        (/^\d+$/.test(text) ? all[Number(text) - 1] : undefined)
      if (match) return match
      throw new Error(`No checklist item "${ref}". Items: ${all.map((item) => item.label).join("; ")}.`)
    }
    const setCheck = (ref: string | number, on: boolean, event?: Event) => {
      open()
      const { id } = resolveCheck(ref)
      const checked = context.store.get().checked
      if (checked.includes(id) === on) return false
      const order = checklist().map((item) => item.id)
      const next = on
        ? order.filter((item) => item === id || checked.includes(item))
        : checked.filter((item) => item !== id)
      return change("checked", next, { reason: on ? "check" : "uncheck", event })
    }
    const openItems = () => checklist().filter((item) => !context.store.get().checked.includes(item.id))
    const decide = (decision: ArtifactDecision, event?: Event) => {
      open()
      const version = current()
      if (!version) throw new Error("There's no version to review.")
      const items = openItems()
      if (decision === "approved" && items.length) {
        throw new Error(`Check every item before approving. Open: ${items.map((item) => item.label).join("; ")}.`)
      }
      const reason = decision === "approved" ? "approve" : "request-changes"
      if (dispatch(context, "onDecision", decision, { reason, version, open: items, event })) return false
      context.store.set({ decision, decided: version.id })
      return true
    }
    return {
      versions,
      checklist,
      /** The selected version compared with the one before it. */
      rows: () => {
        const all = versions()
        const version = current()
        if (!version) return []
        return compareVersions(all[all.indexOf(version) - 1], version)
      },
      /** Versions and checklist items with their state, for agents. */
      items: () => {
        const { version, checked } = context.store.get()
        return [
          ...versions().map((item) => ({
            value: item.id,
            label: item.label,
            kind: "version",
            selected: item.id === version,
          })),
          ...checklist().map((item) => ({
            value: item.id,
            label: item.label,
            kind: "check",
            checked: checked.includes(item.id),
          })),
        ]
      },
      /** Show a version (by id, label or number) compared with the one before it. */
      selectVersion: (version: string | number, event?: Event) => {
        const { id } = resolveVersion(version)
        if (context.store.get().version === id) return false
        return change("version", id, { reason: "select", event })
      },
      /** Mark the changes inline, or read the version clean. */
      showChanges: (show: boolean = true) => {
        if (context.store.get().changes === show) return false
        context.store.set({ changes: show })
        return true
      },
      toggleChanges: () => context.store.set({ changes: !context.store.get().changes }),
      /** Tick a checklist item (by id, label or number). */
      checkItem: (item: string | number, event?: Event) => setCheck(item, true, event),
      uncheckItem: (item: string | number, event?: Event) => setCheck(item, false, event),
      toggleItem: (item: string, event?: Event) =>
        setCheck(item, !context.store.get().checked.includes(resolveCheck(item).id), event),
      openItems,
      /** Approve the selected version. Every checklist item must be checked. */
      approve: (event?: Event) => decide("approved", event),
      /** Send the selected version back with the checklist items still open. */
      requestChanges: (event?: Event) => decide("changes-requested", event),
      /** Undo a decision so the review can continue. */
      reopen: () => {
        if (!context.store.get().decision) return false
        context.store.set({ decision: null, decided: null })
        return true
      },
    }
  },
  agent: {
    actions: ["selectVersion", "showChanges", "checkItem", "uncheckItem", "approve", "requestChanges", "reopen"],
    items: (api) => api.items(),
  },
  slots: (slot) => ({
    root: slot<
      {},
      {
        version: string
        checked: string[]
        changes: boolean
        decision: ArtifactDecision | null
        decided: string | null
      }
    >({
      attrs: (state) => ({
        "data-decision": state.decision ?? undefined,
        "data-changes": state.changes ? "" : undefined,
      }),
      state: (state) => ({
        version: state.version,
        checked: state.checked,
        changes: state.changes,
        decision: state.decision,
        decided: state.decided,
      }),
    }),
    version: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({ type: "button", "aria-pressed": String(state.version === part.key) }),
      press: ({ api, key }, event) => {
        api.selectVersion(key, event)
      },
    }),
    changes: slot({
      attrs: (state) => ({ type: "button", "aria-pressed": String(state.changes) }),
      press: ({ api }) => {
        api.toggleChanges()
      },
    }),
    check: slot<{ value: string }>({
      props: { value: "string" },
      role: "checkbox",
      focus: "native",
      attrs: (state, part) => ({
        type: "button",
        "aria-checked": String(state.checked.includes(part.key)),
        "aria-disabled": state.decision ? "true" : undefined,
      }),
      press: ({ api, key, store }, event) => {
        if (!store.get().decision) api.toggleItem(key, event)
      },
    }),
    approve: slot({
      present: (state) => !state.decision,
      attrs: (state, part) => ({
        type: "button",
        "aria-disabled": part.api.checklist().some((item) => !state.checked.includes(item.id)) ? "true" : undefined,
      }),
      press: ({ api }, event) => {
        if (!api.openItems().length) api.approve(event)
      },
    }),
    requestChanges: slot({
      present: (state) => !state.decision,
      attrs: () => ({ type: "button" }),
      press: ({ api }, event) => {
        api.requestChanges(event)
      },
    }),
    reopen: slot({
      present: (state) => !!state.decision,
      attrs: () => ({ type: "button" }),
      press: ({ api }) => {
        api.reopen()
      },
    }),
  }),
})
