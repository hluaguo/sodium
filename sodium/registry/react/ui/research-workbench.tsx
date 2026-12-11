"use client"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { AnimatedNumber } from "./animated-number"
import { buttonAttrs } from "./button"
import { StatusGlyph } from "./status-glyph"
import {
  findingSupported,
  researchStats,
  researchWorkbenchPrimitive,
  type ResearchBrief,
  type ResearchFinding,
  type ResearchReview,
  type ResearchReviewReason,
  type ResearchSource,
} from "@/lib/sodium-research-workbench"
import "./research-workbench.css"

export type { ResearchBrief, ResearchFinding, ResearchReview, ResearchSource }
export type { FindingVerdict, ResearchReviewReason, ResearchSourceStatus } from "@/lib/sodium-research-workbench"

const { Root, Body, Source, SourceToggle, Finding, Keep, Drop, Submit, Reopen } = createParts(
  researchWorkbenchPrimitive,
  {
    root: "section",
    body: "div",
    source: "li",
    sourceToggle: "button",
    finding: "li",
    keep: "button",
    drop: "button",
    submit: "button",
    reopen: "button",
  },
)

function host(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return url
  }
}

export type ResearchWorkbenchProps = {
  sources: ResearchSource[]
  findings: ResearchFinding[]
  question?: string
  label?: string
  value?: ResearchReview
  defaultValue?: ResearchReview
  onValueChange?: (value: ResearchReview, details: ChangeDetails<ResearchReviewReason>) => void
  onSubmit?: (brief: ResearchBrief, details: { reason: "submit"; event?: Event }) => void
  submitLabel?: string
}

export function ResearchWorkbench(props: ResearchWorkbenchProps) {
  const index = (id: string) => props.sources.findIndex((source) => source.id === id) + 1
  return (
    <Root
      data-sodium-block=""
      sources={props.sources}
      findings={props.findings}
      value={props.value}
      defaultValue={props.defaultValue}
      onValueChange={props.onValueChange}
      onSubmit={props.onSubmit}
      role="group"
      aria-label={props.question ?? props.label ?? "Research"}
    >
      {(state) => {
        const stats = researchStats(props.sources, props.findings, state.value)
        return (
          <>
            {props.question ? (
              <header data-sd-research-head="">
                <strong>{props.question}</strong>
              </header>
            ) : null}
            <Body data-sd-research-body="">
              <section data-sd-research-column="sources" aria-label="Sources">
                <div data-sd-research-label="" aria-hidden="true">
                  <span>Sources</span>
                  <span data-sd-research-count="">
                    <AnimatedNumber value={stats.included} />/{props.sources.length}
                  </span>
                </div>
                <ol data-sd-research-sources="">
                  {props.sources.map((source, i) => {
                    const excluded = state.value.excluded.includes(source.id)
                    const busy = source.status === "reading" || source.status === "failed"
                    return (
                      <Source
                        key={source.id}
                        tabIndex={-1}
                        data-research-source-id={source.id}
                        value={source.id}
                        data-status={source.status ?? "read"}
                      >
                        <span data-sd-research-index="" aria-hidden="true">
                          {i + 1}
                        </span>
                        <span data-sd-research-copy="">
                          {source.url ? (
                            <a data-sd-research-title="" href={source.url} target="_blank" rel="noreferrer">
                              {source.title}
                            </a>
                          ) : (
                            <span data-sd-research-title="">{source.title}</span>
                          )}
                          {busy || source.url ? (
                            <small data-sd-research-meta="">
                              {busy ? <StatusGlyph status={source.status === "reading" ? "running" : "error"} /> : null}
                              <span>
                                {source.status === "reading"
                                  ? "Reading"
                                  : source.status === "failed"
                                    ? "Couldn't read"
                                    : host(source.url!)}
                              </span>
                            </small>
                          ) : null}
                          {source.excerpt ? <q data-sd-research-excerpt="">{source.excerpt}</q> : null}
                        </span>
                        <SourceToggle
                          value={source.id}
                          aria-label={`Use source: ${source.title}`}
                          title={excluded ? "Include" : "Exclude"}
                        >
                          <svg
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <rect x="2.75" y="2.75" width="10.5" height="10.5" rx="3" />
                            <path data-sd-research-tick="" d="m5.5 8.25 1.75 1.75 3.25-3.75" />
                          </svg>
                        </SourceToggle>
                      </Source>
                    )
                  })}
                </ol>
              </section>
              <section data-sd-research-column="findings" aria-label="Findings">
                <div data-sd-research-label="" aria-hidden="true">
                  <span>Findings</span>
                  <span data-sd-research-count="">
                    <AnimatedNumber value={stats.kept} />/{props.findings.length}
                  </span>
                </div>
                <ol data-sd-research-findings="">
                  {props.findings.map((finding, i) => {
                    const verdict = state.value.verdicts[finding.id]
                    const supported = findingSupported(finding, props.sources, state.value)
                    const name = `finding ${i + 1}`
                    return (
                      <Finding key={finding.id} value={finding.id}>
                        <span data-sd-research-verdict="" aria-hidden="true">
                          <StatusGlyph
                            status={
                              verdict === "kept" && supported
                                ? "complete"
                                : verdict === "dropped"
                                  ? "skipped"
                                  : "pending"
                            }
                          />
                        </span>
                        <span data-sd-research-copy="">
                          <span data-sd-research-text="">{finding.text}</span>
                          <span
                            data-sd-research-refs=""
                            aria-label={`Sources ${finding.sources.map(index).join(", ")}`}
                          >
                            {finding.sources.map((id) => (
                              <button
                                type="button"
                                key={id}
                                data-sd-research-ref=""
                                data-excluded={state.value.excluded.includes(id) ? "" : undefined}
                                aria-label={`Reveal source ${index(id)}`}
                                onClick={(event) => {
                                  const source = event.currentTarget
                                    .closest("[data-slot='research-workbench']")
                                    ?.querySelector<HTMLElement>(`[data-research-source-id="${CSS.escape(id)}"]`)
                                  source?.focus()
                                }}
                              >
                                {index(id)}
                              </button>
                            ))}
                            {!supported ? <span data-sd-research-warning="">No included source</span> : null}
                          </span>
                        </span>
                        <span data-sd-research-actions="">
                          <Drop value={finding.id} aria-label={`Drop ${name}`}>
                            Drop
                          </Drop>
                          <Keep value={finding.id} aria-label={`Keep ${name}`}>
                            Keep
                          </Keep>
                        </span>
                      </Finding>
                    )
                  })}
                </ol>
              </section>
            </Body>
            <footer data-sd-research-footer="">
              <span data-sd-research-readable="" role="status">
                {state.submitted ? "Brief compiled. " : ""}
                {stats.ready} {stats.ready === 1 ? "finding" : "findings"} from {stats.sources}{" "}
                {stats.sources === 1 ? "source" : "sources"} ready
              </span>
              <span data-sd-research-total="" aria-hidden="true">
                {state.submitted ? <StatusGlyph status="complete" /> : null}
                <span>
                  <AnimatedNumber value={stats.ready} /> {stats.ready === 1 ? "finding" : "findings"}
                </span>
                <span>
                  <AnimatedNumber value={stats.sources} /> {stats.sources === 1 ? "source" : "sources"}
                </span>
              </span>
              <Reopen {...buttonAttrs("ghost", "sm")}>Edit</Reopen>
              <Submit {...buttonAttrs("primary", "sm")}>{props.submitLabel ?? "Compile brief"}</Submit>
            </footer>
          </>
        )
      }}
    </Root>
  )
}
