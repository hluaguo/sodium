import { For, Show } from "solid-js"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/solid/primitive"
import { AnimatedNumber } from "./animated-number"
import { buttonAttrs } from "./button"
import { StatusGlyph } from "./status-glyph"
import {
  artifactReviewPrimitive,
  compareVersions,
  comparisonStats,
  type ArtifactCheck,
  type ArtifactDecision,
  type ArtifactDecisionDetails,
  type ArtifactVersion,
} from "@/lib/sodium-artifact-review"
import "./artifact-review.css"

export type { ArtifactCheck, ArtifactDecision, ArtifactDecisionDetails, ArtifactVersion }
export type { ArtifactBlock, ArtifactBlockKind } from "@/lib/sodium-artifact-review"

const { Root, Version, Changes, Check, Approve, RequestChanges, Reopen } = createParts(artifactReviewPrimitive, {
  root: "section",
  version: "button",
  changes: "button",
  check: "button",
  approve: "button",
  requestChanges: "button",
  reopen: "button",
})

export type ArtifactReviewProps = {
  /** What's being reviewed. Shown as the heading and used as the accessible name. */
  title: string
  /** Oldest first. Each is compared with the one before it. */
  versions: ArtifactVersion[]
  /** What must hold before the artifact can be approved. */
  checklist: ArtifactCheck[]
  /** Id of the version shown. Defaults to the latest. */
  version?: string
  defaultVersion?: string
  onVersionChange?: (version: string, details: ChangeDetails<"select">) => void
  /** Ids of the checked items. */
  checked?: string[]
  defaultChecked?: string[]
  onCheckedChange?: (checked: string[], details: ChangeDetails<"check" | "uncheck">) => void
  /** Approve, or send back with the items still open. */
  onDecision?: (decision: ArtifactDecision, details: ArtifactDecisionDetails) => void
}

/**
 * Review a generated artifact before it ships. Step through its versions with
 * each one's changes marked inline, work through the checklist, then approve
 * it or send it back with what's still open.
 */
export function ArtifactReview(props: ArtifactReviewProps) {
  return (
    <Root
      data-sodium-block=""
      versions={props.versions}
      checklist={props.checklist}
      version={props.version}
      defaultVersion={props.defaultVersion}
      onVersionChange={props.onVersionChange}
      checked={props.checked}
      defaultChecked={props.defaultChecked}
      onCheckedChange={props.onCheckedChange}
      onDecision={props.onDecision}
      role="group"
      aria-label={props.title}
    >
      {(state) => {
        const index = () => {
          const i = props.versions.findIndex((item) => item.id === state.version)
          return i < 0 ? props.versions.length - 1 : i
        }
        const current = () => props.versions[index()]
        const base = () => props.versions[index() - 1]
        const rows = () => (current() ? compareVersions(base(), current()!) : [])
        const stats = () => comparisonStats(rows())
        const done = () => props.checklist.filter((item) => state.checked.includes(item.id)).length
        const decided = () => props.versions.find((item) => item.id === state.decided)?.label ?? ""
        return (
          <>
            <header data-sd-artifact-head="">
              <strong>{props.title}</strong>
              <div data-sd-artifact-versions="" role="group" aria-label="Versions">
                <For each={props.versions}>
                  {(version) => (
                    <Version value={version.id} aria-label={`Show ${version.label}`}>
                      {version.label}
                    </Version>
                  )}
                </For>
              </div>
            </header>
            <div data-sd-artifact-body="">
              <article data-sd-artifact-doc="" aria-label={`${props.title}, ${current()?.label ?? ""}`}>
                <Show when={base()}>
                  <div data-sd-artifact-compare="">
                    <span data-sd-artifact-readable="">
                      Changes from {base()!.label}: {stats().added} words added, {stats().removed} removed
                    </span>
                    <span data-sd-artifact-total="" aria-hidden="true">
                      <span>
                        {base()!.label} → {current()!.label}
                      </span>
                      <span data-sd-artifact-add="">
                        +<AnimatedNumber value={stats().added} />
                      </span>
                      <span data-sd-artifact-del="">
                        −<AnimatedNumber value={stats().removed} />
                      </span>
                    </span>
                    <Changes aria-label="Show changes">Changes</Changes>
                  </div>
                </Show>
                <div data-sd-artifact-blocks="">
                  <For each={rows()}>
                    {(row) => (
                      <p data-sd-artifact-block="" data-kind={row.kind} data-change={row.change}>
                        <For each={row.segments}>
                          {(segment) =>
                            segment.type === "add" ? (
                              <ins>{segment.text}</ins>
                            ) : segment.type === "del" ? (
                              <del>{segment.text}</del>
                            ) : (
                              <span>{segment.text}</span>
                            )
                          }
                        </For>
                      </p>
                    )}
                  </For>
                </div>
              </article>
              <aside data-sd-artifact-review="" aria-label="Review">
                <div data-sd-artifact-label="" aria-hidden="true">
                  <span>Checklist</span>
                  <span data-sd-artifact-count="">
                    <AnimatedNumber value={done()} />/{props.checklist.length}
                  </span>
                </div>
                <ul data-sd-artifact-checklist="">
                  <For each={props.checklist}>
                    {(item) => (
                      <li>
                        <Check value={item.id}>
                          <svg
                            data-sd-artifact-box=""
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.5"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            aria-hidden="true"
                          >
                            <rect x="2.75" y="2.75" width="10.5" height="10.5" rx="3" />
                            <path data-sd-artifact-tick="" d="m5.5 8.25 1.75 1.75 3.25-3.75" />
                          </svg>
                          <span>{item.label}</span>
                        </Check>
                      </li>
                    )}
                  </For>
                </ul>
                <div data-sd-artifact-actions="">
                  <span data-sd-artifact-status="" role="status">
                    <Show when={state.decision}>
                      <StatusGlyph status={state.decision === "approved" ? "complete" : "waiting"} />
                      <span>
                        {state.decision === "approved" ? `Approved ${decided()}` : `Changes requested on ${decided()}`}
                      </span>
                    </Show>
                  </span>
                  <RequestChanges {...buttonAttrs("outline", "sm")}>Request changes</RequestChanges>
                  <Approve {...buttonAttrs("primary", "sm")}>Approve {current()?.label}</Approve>
                  <Reopen {...buttonAttrs("ghost", "sm")}>Reopen</Reopen>
                </div>
              </aside>
            </div>
          </>
        )
      }}
    </Root>
  )
}
