import { createMemo, createSignal, For, onSettled, Show } from "solid-js"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import { Toggle } from "./toggle"
import { observeFilterFlip } from "@/lib/sodium-flip"
import {
  feedbackStatusLabels,
  feedbackVoteLabel,
  feedbackVotes,
  formatFeedbackVotes,
  rankFeedback,
  requestFeedbackUpdate,
  type FeedbackRoadmapProps,
  type FeedbackSort,
} from "@/lib/sodium-feedback-roadmap"
import "./feedback-roadmap.css"

export type { FeedbackRequest, FeedbackRoadmapProps, FeedbackSort, FeedbackStatus } from "@/lib/sodium-feedback-roadmap"

/** A controlled feature backlog with reversible votes and stable ranking. */
export function FeedbackRoadmap(props: FeedbackRoadmapProps) {
  const [localSort, setLocalSort] = createSignal<FeedbackSort>(() => props.defaultSort ?? "votes")
  const sort = () => props.sort ?? localSort()
  const sorted = createMemo(() => rankFeedback(props.requests, sort()))
  const requests = createMemo(() => new Map(props.requests.map((request) => [request.id, request])))
  const request = (id: string) => requests().get(id)!
  const voted = createMemo(() => new Set(props.votedIds))
  const title = () => props.title ?? "Feedback roadmap"
  let list!: HTMLOListElement

  onSettled(() => observeFilterFlip(list, "[data-feedback-request]"))

  const chooseSort = (next: FeedbackSort) => {
    if (next === sort()) return
    if (props.sort === undefined) setLocalSort(next)
    props.onSortChange?.(next)
  }

  return (
    <section data-slot="feedback-roadmap" data-sodium-block="" data-sort={sort()} aria-label={title()}>
      <header data-slot="feedback-roadmap-header">
        <h2 data-slot="feedback-roadmap-title">{title()}</h2>
        <Show when={props.requests.length > 1 && (props.sort === undefined || props.onSortChange)}>
          <SegmentedControl<FeedbackSort>
            aria-label="Sort feedback"
            size="sm"
            value={sort()}
            onValueChange={(next) => next && chooseSort(next)}
          >
            <SegmentedControlItem value="votes">Top voted</SegmentedControlItem>
            <SegmentedControlItem value="recent">Recent</SegmentedControlItem>
          </SegmentedControl>
        </Show>
      </header>
      <ol ref={list} data-slot="feedback-roadmap-list" aria-label="Feature requests">
        <For each={sorted().map((item) => item.id)}>
          {(id, index) => (
            <li
              data-slot="feedback-roadmap-request"
              data-feedback-request=""
              data-id={id}
              data-votes={feedbackVotes(request(id).votes)}
              data-voted={voted().has(id) ? "" : undefined}
            >
              <span data-slot="feedback-roadmap-rank" aria-hidden="true">
                {String(index() + 1).padStart(2, "0")}
              </span>
              <div data-slot="feedback-roadmap-copy">
                <div data-slot="feedback-roadmap-heading">
                  <h3>{request(id).title}</h3>
                  <Show when={request(id).status}>
                    {(status) => (
                      <span data-slot="feedback-roadmap-status" data-status={status()}>
                        <span aria-hidden="true" />
                        {feedbackStatusLabels[status()]}
                      </span>
                    )}
                  </Show>
                </div>
                <Show when={request(id).description}>{(description) => <p>{description()}</p>}</Show>
              </div>
              <Toggle
                variant="ghost"
                data-feedback-vote=""
                aria-label={feedbackVoteLabel(request(id), props.requests)}
                aria-description={`${feedbackVotes(request(id).votes)} votes`}
                pressed={voted().has(id)}
                onPressedChange={(pressed) => requestFeedbackUpdate(list, () => props.onVoteChange(id, pressed))}
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M8 13V3m-4 4 4-4 4 4" />
                </svg>
                <span
                  data-slot="feedback-roadmap-count"
                  aria-hidden="true"
                  title={String(feedbackVotes(request(id).votes))}
                >
                  {formatFeedbackVotes(request(id).votes)}
                </span>
              </Toggle>
            </li>
          )}
        </For>
      </ol>
      <Show when={!props.requests.length}>
        <p data-slot="feedback-roadmap-empty">No feature requests yet.</p>
      </Show>
    </section>
  )
}
