import { createChange, definePrimitive, dispatch, type ChangeDetails } from "@ui-sdk/core"

import { hoverCollection } from "./sodium-hover-collection.ts"

export type ResearchSourceStatus = "reading" | "read" | "failed"
export type ResearchSource = {
  id: string
  title: string
  /** Shown as the source's host; the title links to it. */
  url?: string
  /** A short quote or note from the source. */
  excerpt?: string
  /** `"reading"` while the agent is still collecting from it; `"failed"` can't support findings. */
  status?: ResearchSourceStatus
}
export type ResearchFinding = {
  id: string
  text: string
  /** Ids of the sources that support it. */
  sources: string[]
}
export type FindingVerdict = "kept" | "dropped"
export type ResearchReview = {
  /** Ids of sources left out of the brief. */
  excluded: string[]
  /** Finding id → "kept" | "dropped". Findings without an entry are pending. */
  verdicts: Record<string, FindingVerdict>
}
export type ResearchReviewReason = "exclude-source" | "include-source" | "keep" | "drop" | "reset" | "keep-supported"
export type ResearchBrief = { findings: ResearchFinding[]; sources: ResearchSource[] }

type ResearchWorkbenchOptions = {
  sources?: ResearchSource[]
  findings?: ResearchFinding[]
  value?: ResearchReview
  defaultValue?: ResearchReview
  onValueChange?: (value: ResearchReview, details: ChangeDetails<ResearchReviewReason>) => void
  onSubmit?: (brief: ResearchBrief, details: { reason: "submit"; event?: Event }) => void
}
type Active = { kind: "source" | "finding"; id: string } | null
type ResearchWorkbenchState = { value: ResearchReview; submitted: boolean; active: Active; focused: Active }

const empty: ResearchReview = { excluded: [], verdicts: {} }

/** Whether a finding still has a usable source: cited, read and not excluded. */
export function findingSupported(finding: ResearchFinding, sources: ResearchSource[], review: ResearchReview) {
  return finding.sources.some((id) => {
    const source = sources.find((item) => item.id === id)
    return !!source && (source.status === undefined || source.status === "read") && !review.excluded.includes(id)
  })
}

/**
 * What the brief would hold right now: kept findings that still have a
 * usable source, and the included sources they cite, in source order.
 */
export function researchBrief(
  sources: ResearchSource[],
  findings: ResearchFinding[],
  review: ResearchReview,
): ResearchBrief {
  const kept = findings.filter(
    (finding) => review.verdicts[finding.id] === "kept" && findingSupported(finding, sources, review),
  )
  const cited = new Set(kept.flatMap((finding) => finding.sources))
  return {
    findings: kept,
    sources: sources.filter(
      (source) =>
        cited.has(source.id) &&
        (source.status === undefined || source.status === "read") &&
        !review.excluded.includes(source.id),
    ),
  }
}

/** Counts for the summary line. */
export function researchStats(sources: ResearchSource[], findings: ResearchFinding[], review: ResearchReview) {
  let kept = 0
  let dropped = 0
  let pending = 0
  let unsupported = 0
  for (const finding of findings) {
    const verdict = review.verdicts[finding.id]
    if (!findingSupported(finding, sources, review)) unsupported++
    if (verdict === "kept") kept++
    else if (verdict === "dropped") dropped++
    else pending++
  }
  const brief = researchBrief(sources, findings, review)
  return {
    kept,
    dropped,
    pending,
    unsupported,
    ready: brief.findings.length,
    sources: brief.sources.length,
    included: sources.length - review.excluded.length,
  }
}

/**
 * A research session under review. People and agents include or exclude
 * sources, keep or drop each finding, and compile the brief: the kept
 * findings that a remaining source still supports.
 */
export const researchWorkbenchPrimitive = definePrimitive({
  name: "research-workbench",
  options: {
    sources: "value",
    findings: "value",
    value: "value",
    defaultValue: "value",
    onValueChange: "callback",
    onSubmit: "callback",
  },
  controlled: ["value"],
  state: (options: ResearchWorkbenchOptions): ResearchWorkbenchState => ({
    value: options.value ?? options.defaultValue ?? empty,
    submitted: false,
    active: null,
    focused: null,
  }),
  sync: (options) => (options.value === undefined ? {} : { value: options.value }),
  api: (context) => {
    const change = createChange(context)
    const sources = () => context.options().sources ?? []
    const findings = () => context.options().findings ?? []
    const review = () => context.store.get().value
    const open = () => {
      if (context.store.get().submitted) throw new Error("The brief is compiled. Reopen it to change the review.")
    }
    const resolveSource = (ref: string | number) => {
      const all = sources()
      const text = String(ref)
        .trim()
        .replace(/^\[|\]$/g, "")
        .replace(/^source\s+(\d+)(:.*)?$/i, "$1")
      const match =
        all.find((source) => source.id === text) ??
        all.find((source) => source.title.toLowerCase() === text.toLowerCase()) ??
        (/^\d+$/.test(text) ? all[Number(text) - 1] : undefined)
      if (match) return match
      throw new Error(
        `No source "${ref}". Sources: ${all.map((source, index) => `Source ${index + 1}: ${source.title}`).join("; ")}.`,
      )
    }
    const resolveFinding = (ref: string | number) => {
      const all = findings()
      const text = String(ref)
        .trim()
        .replace(/^#/, "")
        .replace(/^finding\s+(\d+)(:.*)?$/is, "$1")
      const match =
        all.find((finding) => finding.id === text) ??
        all.find((finding) => finding.text.toLowerCase() === text.toLowerCase()) ??
        (/^\d+$/.test(text) ? all[Number(text) - 1] : undefined)
      if (match) return match
      throw new Error(
        `No finding "${ref}". Findings: ${all.map((finding, index) => `Finding ${index + 1} (${finding.id})`).join(", ")}.`,
      )
    }
    const setExcluded = (ref: string | number, excluded: boolean, event?: Event) => {
      open()
      const { id } = resolveSource(ref)
      const current = review()
      if (current.excluded.includes(id) === excluded) return false
      const next = excluded ? [...current.excluded, id] : current.excluded.filter((item) => item !== id)
      return change(
        "value",
        { ...current, excluded: next },
        { reason: excluded ? "exclude-source" : "include-source", event },
      )
    }
    const decide = (ref: string | number, verdict: FindingVerdict | undefined, event?: Event) => {
      open()
      const finding = resolveFinding(ref)
      const current = review()
      if (verdict === "kept" && !findingSupported(finding, sources(), current)) {
        throw new Error(
          `Finding "${finding.id}" has no included source. Include one of: ${finding.sources.map((id) => sources().find((source) => source.id === id)?.title ?? id).join("; ")}.`,
        )
      }
      const verdicts = { ...current.verdicts }
      if (verdict) verdicts[finding.id] = verdict
      else delete verdicts[finding.id]
      return change(
        "value",
        { ...current, verdicts },
        { reason: verdict === "kept" ? "keep" : verdict === "dropped" ? "drop" : "reset", event },
      )
    }
    return {
      /** Sources and findings with their review state, for agents. */
      items: () => {
        const current = review()
        return [
          ...sources().map((source, index) => ({
            value: source.id,
            label: `Source ${index + 1}: ${source.title}`,
            kind: "source",
            included: !current.excluded.includes(source.id),
            status: source.status ?? "read",
          })),
          ...findings().map((finding, index) => ({
            value: finding.id,
            label: `Finding ${index + 1}: ${finding.text}`,
            kind: "finding",
            verdict: current.verdicts[finding.id] ?? "pending",
            supported: findingSupported(finding, sources(), current),
          })),
        ]
      },
      sources,
      findings,
      /** Whether a finding (by id) still has a usable source under a review. */
      supported: (id: string, value: ResearchReview = review()) => {
        const finding = findings().find((item) => item.id === id)
        return !!finding && findingSupported(finding, sources(), value)
      },
      /** Whether a source or finding is linked to the one being pointed at. */
      linked: (active: Active, kind: "source" | "finding", id: string) => {
        if (!active) return false
        if (active.kind === kind) return active.id === id
        const finding = findings().find((item) => item.id === (kind === "finding" ? id : active.id))
        return !!finding?.sources.includes(kind === "source" ? id : active.id)
      },
      /** The brief that `submit` would send. */
      brief: () => researchBrief(sources(), findings(), review()),
      /** Leave a source (by id, title or number) out of the brief. */
      excludeSource: (source: string | number, event?: Event) => setExcluded(source, true, event),
      includeSource: (source: string | number, event?: Event) => setExcluded(source, false, event),
      toggleSource: (source: string, event?: Event) =>
        setExcluded(source, !review().excluded.includes(resolveSource(source).id), event),
      /** Keep a finding (by id, text or number). It needs an included source. */
      keepFinding: (finding: string | number, event?: Event) => decide(finding, "kept", event),
      dropFinding: (finding: string | number, event?: Event) => decide(finding, "dropped", event),
      resetFinding: (finding: string | number, event?: Event) => decide(finding, undefined, event),
      toggleFinding: (finding: string, verdict: FindingVerdict, event?: Event) =>
        decide(finding, review().verdicts[resolveFinding(finding).id] === verdict ? undefined : verdict, event),
      /** Keep every pending finding that still has an included source. */
      keepSupported: (event?: Event) => {
        open()
        const current = review()
        const verdicts = { ...current.verdicts }
        for (const finding of findings())
          if (!verdicts[finding.id] && findingSupported(finding, sources(), current)) verdicts[finding.id] = "kept"
        if (Object.keys(verdicts).length === Object.keys(current.verdicts).length) return false
        return change("value", { ...current, verdicts }, { reason: "keep-supported", event })
      },
      /** Compile the brief from the kept, supported findings. */
      submit: (event?: Event) => {
        open()
        const brief = researchBrief(sources(), findings(), review())
        if (!brief.findings.length)
          throw new Error("Keep at least one finding with an included source before compiling the brief.")
        if (dispatch(context, "onSubmit", brief, { reason: "submit", event })) return false
        context.store.set({ submitted: true })
        return true
      },
      /** Unlock a compiled brief for more review. */
      reopen: () => {
        if (!context.store.get().submitted) return false
        context.store.set({ submitted: false })
        return true
      },
      /** Cross-highlights a source and the findings that cite it, or a finding and its sources. */
      point: (kind: "source" | "finding", id: string | null) => {
        const active = id === null ? null : { kind, id }
        const current = context.store.get().active
        if (current?.kind !== active?.kind || current?.id !== active?.id) context.store.set({ active })
      },
      focus: (focused: Active) => {
        context.store.set(focused ? { active: null, focused } : { focused })
      },
    }
  },
  agent: {
    actions: [
      "excludeSource",
      "includeSource",
      "keepFinding",
      "dropFinding",
      "resetFinding",
      "keepSupported",
      "submit",
      "reopen",
    ],
    items: (api) => api.items(),
  },
  slots: (slot) => ({
    root: slot<{}, { value: ResearchReview; submitted: boolean }>({
      attrs: (state) => ({
        "data-submitted": state.submitted ? "" : undefined,
        "data-linking": (state.active ?? state.focused)?.kind,
      }),
      state: (state) => ({ value: state.value, submitted: state.submitted }),
    }),
    body: slot({
      attrs: () => ({ "data-sd-hover-collection": "" }),
      bind: (el, { api }) => {
        const hover = hoverCollection((item) => {
          api.point(
            item?.dataset.slot === "research-workbench-source" ? "source" : "finding",
            item?.dataset.sdHoverItem ?? null,
          )
        })
        el.addEventListener("pointerover", hover.onPointerOver)
        el.addEventListener("pointerleave", hover.onPointerLeave)
        el.addEventListener("pointercancel", hover.onPointerCancel)
        return () => {
          el.removeEventListener("pointerover", hover.onPointerOver)
          el.removeEventListener("pointerleave", hover.onPointerLeave)
          el.removeEventListener("pointercancel", hover.onPointerCancel)
        }
      },
    }),
    source: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        "data-excluded": state.value.excluded.includes(part.key) ? "" : undefined,
        "data-sd-hover-item": part.key,
        "data-linked": part.api.linked(state.active ?? state.focused, "source", part.key) ? "" : undefined,
      }),
      on: {
        focusin: (_event, { api, key }) => api.focus({ kind: "source", id: key }),
        focusout: (event, { api, el }) => {
          if (!el?.contains((event as FocusEvent).relatedTarget as Node | null)) api.focus(null)
        },
      },
    }),
    sourceToggle: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        "aria-pressed": String(!state.value.excluded.includes(part.key)),
        "aria-disabled": state.submitted ? "true" : undefined,
      }),
      press: ({ api, key, store }, event) => {
        if (!store.get().submitted) api.toggleSource(key, event)
      },
    }),
    finding: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        "data-verdict": state.value.verdicts[part.key] ?? "pending",
        "data-unsupported": part.api.supported(part.key, state.value) ? undefined : "",
        "data-sd-hover-item": part.key,
        "data-linked": part.api.linked(state.active ?? state.focused, "finding", part.key) ? "" : undefined,
      }),
      on: {
        focusin: (_event, { api, key }) => api.focus({ kind: "finding", id: key }),
        focusout: (event, { api, el }) => {
          if (!el?.contains((event as FocusEvent).relatedTarget as Node | null)) api.focus(null)
        },
      },
    }),
    keep: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        "aria-pressed": String(state.value.verdicts[part.key] === "kept"),
        "aria-disabled":
          state.submitted || (!part.api.supported(part.key, state.value) && state.value.verdicts[part.key] !== "kept")
            ? "true"
            : undefined,
      }),
      press: ({ api, key, store }, event) => {
        const { submitted, value } = store.get()
        if (submitted || (!api.supported(key, value) && value.verdicts[key] !== "kept")) return
        api.toggleFinding(key, "kept", event)
      },
    }),
    drop: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        "aria-pressed": String(state.value.verdicts[part.key] === "dropped"),
        "aria-disabled": state.submitted ? "true" : undefined,
      }),
      press: ({ api, key, store }, event) => {
        if (!store.get().submitted) api.toggleFinding(key, "dropped", event)
      },
    }),
    submit: slot({
      present: (state) => !state.submitted,
      attrs: (state, part) => ({
        type: "button",
        "aria-disabled": researchBrief(part.api.sources(), part.api.findings(), state.value).findings.length
          ? undefined
          : "true",
      }),
      press: ({ api }, event) => {
        if (api.brief().findings.length) api.submit(event)
      },
    }),
    reopen: slot({
      present: (state) => state.submitted,
      attrs: () => ({ type: "button" }),
      press: ({ api }) => {
        api.reopen()
      },
    }),
  }),
})
