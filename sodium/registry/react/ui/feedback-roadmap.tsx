"use client"
import { useEffect, useRef, useState } from "react"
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
  const [localSort, setLocalSort] = useState<FeedbackSort>(props.defaultSort ?? "votes")
  const sort = props.sort ?? localSort
  const sorted = rankFeedback(props.requests, sort)
  const voted = new Set(props.votedIds)
  const title = props.title ?? "Feedback roadmap"
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => (list.current ? observeFilterFlip(list.current, "[data-feedback-request]") : undefined), [])

  const chooseSort = (next: FeedbackSort) => {
    if (next === sort) return
    if (props.sort === undefined) setLocalSort(next)
    props.onSortChange?.(next)
  }

  return (
    <section data-slot="feedback-roadmap" data-sodium-block="" data-sort={sort} aria-label={title}>
      <header data-slot="feedback-roadmap-header">
        <h2 data-slot="feedback-roadmap-title">{title}</h2>
        {props.requests.length > 1 && (props.sort === undefined || props.onSortChange) && (
          <SegmentedControl<FeedbackSort>
            aria-label="Sort feedback"
            size="sm"
            value={sort}
            onValueChange={(next) => next && chooseSort(next)}
          >
            <SegmentedControlItem value="votes">Top voted</SegmentedControlItem>
            <SegmentedControlItem value="recent">Recent</SegmentedControlItem>
          </SegmentedControl>
        )}
      </header>
      <ol ref={list} data-slot="feedback-roadmap-list" aria-label="Feature requests">
        {sorted.map((request, index) => (
          <li
            key={request.id}
            data-slot="feedback-roadmap-request"
            data-feedback-request=""
            data-id={request.id}
            data-votes={feedbackVotes(request.votes)}
            data-voted={voted.has(request.id) ? "" : undefined}
          >
            <span data-slot="feedback-roadmap-rank" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div data-slot="feedback-roadmap-copy">
              <div data-slot="feedback-roadmap-heading">
                <h3>{request.title}</h3>
                {request.status && (
                  <span data-slot="feedback-roadmap-status" data-status={request.status}>
                    <span aria-hidden="true" />
                    {feedbackStatusLabels[request.status]}
                  </span>
                )}
              </div>
              {request.description && <p>{request.description}</p>}
            </div>
            <Toggle
              variant="ghost"
              data-feedback-vote=""
              aria-label={feedbackVoteLabel(request, props.requests)}
              aria-description={`${feedbackVotes(request.votes)} votes`}
              pressed={voted.has(request.id)}
              onPressedChange={(pressed) =>
                requestFeedbackUpdate(list.current, () => props.onVoteChange(request.id, pressed))
              }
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
                <path d="M8 13V3m-4 4 4-4 4 4" />
              </svg>
              <span data-slot="feedback-roadmap-count" aria-hidden="true" title={String(feedbackVotes(request.votes))}>
                {formatFeedbackVotes(request.votes)}
              </span>
            </Toggle>
          </li>
        ))}
      </ol>
      {!props.requests.length && <p data-slot="feedback-roadmap-empty">No feature requests yet.</p>}
    </section>
  )
}
