"use client"
import { useState, useRef, useLayoutEffect, type CSSProperties } from "react"
import { Button } from "./button"
import { Input, InputClear, InputGroup } from "./input"
import {
  dealStages,
  dealSearch,
  dealTotal,
  dealMoney,
  dealInitials,
  reflowDeals,
  type Deal,
  type DealPipelineProps,
} from "@/lib/sodium-crm-deals"
import "./deal-pipeline.css"

export type { Deal, DealPipelineProps, DealStage } from "@/lib/sodium-crm-deals"

export function DealPipeline(props: DealPipelineProps) {
  const [query, setQuery] = useState("")
  const [mine, setMine] = useState(false)
  const [announcement, setAnnouncement] = useState("")
  const deals = dealSearch(props.deals, query, mine ? props.currentOwner : undefined)
  const total = dealTotal(deals)
  const won = dealTotal(deals, "won")
  const money = (amount: number) => dealMoney(amount, props.currency)
  const amounts = (stage: Deal["stage"]) => dealTotal(deals, stage)

  const root = useRef<HTMLElement>(null)
  const focusId = useRef<string | null>(null)
  useLayoutEffect(() => {
    if (!focusId.current) return
    Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[data-sd-deal-action]") ?? [])
      .find((button) => button.dataset.sdDealAction === focusId.current)
      ?.focus()
    focusId.current = null
  }, [props.deals, announcement])
  function move(deal: Deal, next: Deal["stage"]) {
    const active = root.current?.ownerDocument.activeElement
    if (active instanceof HTMLElement && active.dataset.sdDealAction === deal.id) focusId.current = deal.id
    reflowDeals(root.current, () => props.onMove?.(deal.id, next), "move")
    setAnnouncement(`${deal.name} move requested to ${dealStages.find((stage) => stage.id === next)?.label}.`)
  }

  return (
    <section ref={root} data-slot="deal-pipeline" data-sodium-block="" aria-label="Deal pipeline">
      <div data-slot="deal-pipeline-header">
        <h2 data-slot="deal-pipeline-title">Sales pipeline</h2>
        <div data-slot="deal-pipeline-toolbar">
          <InputGroup>
            <svg
              data-sd-deal-search=""
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="8.5" cy="8.5" r="4.5" />
              <path d="m12 12 4 4" />
            </svg>
            <Input
              aria-label="Search deals"
              type="search"
              placeholder="Search deals"
              value={query}
              onValueChange={(value) => reflowDeals(root.current, () => setQuery(value))}
            />
            <InputClear aria-label="Clear deal search" />
          </InputGroup>
          {props.currentOwner && (
            <div data-slot="deal-pipeline-filters" role="group" aria-label="Deal owner">
              <Button
                variant={mine ? "ghost" : "secondary"}
                size="sm"
                aria-pressed={mine ? "false" : "true"}
                onClick={() => reflowDeals(root.current, () => setMine(false))}
              >
                All deals
              </Button>
              <Button
                variant={mine ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={mine ? "true" : "false"}
                onClick={() => reflowDeals(root.current, () => setMine(true))}
              >
                My deals
              </Button>
            </div>
          )}
        </div>
      </div>
      <div data-slot="deal-pipeline-summary" aria-label="Pipeline totals">
        <div>
          <span>Open pipeline</span>
          <strong>{money(total - won)}</strong>
        </div>
        <div>
          <span>Won value</span>
          <strong>{money(won)}</strong>
        </div>
        <div>
          <span>Opportunities</span>
          <strong>{deals.length}</strong>
        </div>
      </div>
      <div data-slot="deal-pipeline-board">
        {dealStages.map((stage) => {
          const items = deals.filter((deal) => deal.stage === stage.id)
          return (
            <section key={stage.id} data-slot="deal-pipeline-stage" data-stage={stage.id} aria-label={stage.label}>
              <div data-slot="deal-pipeline-stage-head">
                <div data-slot="deal-pipeline-stage-label">
                  <span data-sd-deal-dot="" aria-hidden="true" />
                  <h3 data-slot="deal-pipeline-stage-title">{stage.label}</h3>
                  <span data-sd-deal-count="">{items.length}</span>
                </div>
                <strong data-sd-deal-stage-value="">{money(amounts(stage.id))}</strong>
                <div data-slot="deal-pipeline-track" aria-hidden="true">
                  <span
                    style={
                      {
                        "--sd-deal-share": Math.max(0, Math.min(1, total ? amounts(stage.id) / total : 0)),
                      } as CSSProperties
                    }
                  />
                </div>
              </div>
              <div data-slot="deal-pipeline-cards">
                {items.length === 0 ? (
                  <p data-slot="deal-pipeline-empty">No deals</p>
                ) : (
                  items.map((deal) => (
                    <article
                      key={deal.id}
                      data-slot="deal-pipeline-card"
                      data-sd-deal-id={deal.id}
                      aria-label={deal.name}
                    >
                      <div data-sd-deal-visual={`summary:${deal.id}`} data-sd-deal-summary="">
                        <div data-slot="deal-pipeline-card-name">
                          <strong>{deal.name}</strong>
                          <span>{deal.company}</span>
                        </div>
                        <strong data-slot="deal-pipeline-card-value">{money(deal.value)}</strong>
                      </div>
                      <div data-slot="deal-pipeline-card-foot">
                        <div data-sd-deal-visual={`owner:${deal.id}`} data-sd-deal-owner="">
                          <span data-sd-deal-avatar="" aria-label={deal.owner} role="img">
                            {dealInitials(deal.owner)}
                          </span>
                          <span data-sd-deal-due="">{deal.due}</span>
                        </div>
                        {props.onMove && (
                          <Button
                            data-sd-deal-action={deal.id}
                            data-stage-action={stage.id}
                            size="sm"
                            variant="ghost"
                            aria-label={stage.id === "won" ? `Reopen ${deal.name}` : `Advance ${deal.name}`}
                            title={
                              stage.id === "won"
                                ? "Reopen in Qualified"
                                : stage.id === "qualified"
                                  ? "Move to Proposal"
                                  : "Mark Won"
                            }
                            onClick={() => move(deal, stage.next)}
                          >
                            <span data-sd-deal-action-label="">
                              {stage.id === "won" ? "Reopen" : stage.id === "qualified" ? "Proposal" : "Mark won"}
                            </span>
                            <svg
                              viewBox="0 0 20 20"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              {stage.id === "won" ? (
                                <path d="M16 10H5m4-4-4 4 4 4" />
                              ) : (
                                <path d="M4 10h11m-4-4 4 4-4 4" />
                              )}
                            </svg>
                          </Button>
                        )}
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          )
        })}
      </div>
      <span data-sd-deal-sr="" role="status" aria-live="polite">
        {announcement}
      </span>
    </section>
  )
}
