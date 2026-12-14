import { createMemo, For, Show } from "solid-js"
import type { ChangeDetails } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/solid/primitive"
import { buttonAttrs } from "./button"
import { DiffLines } from "./diff-lines"
import { AnimatedNumber } from "./animated-number"
import { StatusGlyph } from "./status-glyph"
import {
  diffReviewPrimitive,
  diffStats,
  type DiffDecisions,
  type DiffFile,
  type DiffReviewReason,
} from "@/lib/sodium-diff-review"
import "./diff-review.css"

export type { DiffDecisions, DiffFile }
export type { DiffHunk, DiffLine, HunkDecision } from "@/lib/sodium-diff-review"

const { Root, Hunk, Keep, Discard, KeepAll } = createParts(diffReviewPrimitive, {
  root: "section",
  hunk: "div",
  keep: "button",
  discard: "button",
  keepAll: "button",
})

export type DiffReviewProps = {
  files: DiffFile[]
  label?: string
  value?: DiffDecisions
  defaultValue?: DiffDecisions
  onValueChange?: (value: DiffDecisions, details: ChangeDetails<DiffReviewReason>) => void
}

export function DiffReview(props: DiffReviewProps) {
  return (
    <Root
      files={props.files}
      value={props.value}
      defaultValue={props.defaultValue}
      onValueChange={props.onValueChange}
      role="group"
      aria-label={props.label ?? "Proposed changes"}
    >
      {(state) => {
        const stats = createMemo(() => diffStats(props.files, state.value))
        return (
          <>
            <header data-sd-diff-summary="">
              <span data-sd-diff-readable="">
                {stats().changed} files, {stats().additions} additions, {stats().deletions} deletions, {stats().pending}{" "}
                pending
              </span>
              <span data-sd-diff-total="" aria-hidden="true">
                <span>
                  <AnimatedNumber value={stats().changed} /> {stats().changed === 1 ? "file" : "files"}
                </span>
                <span data-sd-diff-add="">
                  +<AnimatedNumber value={stats().additions} />
                </span>
                <span data-sd-diff-del="">
                  −<AnimatedNumber value={stats().deletions} />
                </span>
              </span>
              <KeepAll {...buttonAttrs("outline", "sm")} aria-disabled={stats().pending ? undefined : "true"}>
                Keep all
              </KeepAll>
            </header>
            <For each={props.files}>
              {(file) => (
                <div data-sd-diff-file="">
                  <div data-sd-diff-path="">
                    <span>{file.path}</span>
                  </div>
                  <For each={file.hunks}>
                    {(hunk, index) => {
                      const name = () => `${file.path} #${index() + 1}`
                      const decision = () => state.value[hunk.id]
                      return (
                        <Hunk value={hunk.id}>
                          <div data-sd-diff-hunk-head="">
                            <code>{hunk.header ?? `Change ${index() + 1}`}</code>
                            <span data-sd-diff-verdict="" aria-hidden="true">
                              <Show when={decision()}>
                                <StatusGlyph status={decision() === "kept" ? "complete" : "skipped"} />
                              </Show>
                            </span>
                            <span data-sd-diff-actions="">
                              <Discard
                                {...buttonAttrs(decision() === "discarded" ? "outline" : "ghost", "sm")}
                                value={hunk.id}
                                aria-label={`Discard: ${name()}`}
                              >
                                {decision() === "discarded" ? "Discarded" : "Discard"}
                              </Discard>
                              <Keep
                                {...buttonAttrs(decision() === "kept" ? "primary" : "ghost", "sm")}
                                value={hunk.id}
                                aria-label={`Keep: ${name()}`}
                              >
                                {decision() === "kept" ? "Kept" : "Keep"}
                              </Keep>
                            </span>
                          </div>
                          <DiffLines label={name()} lines={hunk.lines} lineNumbers={hunk.lineNumbers} />
                        </Hunk>
                      )
                    }}
                  </For>
                </div>
              )}
            </For>
          </>
        )
      }}
    </Root>
  )
}
