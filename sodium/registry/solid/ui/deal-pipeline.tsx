import { createMemo, createSignal, For, Show, onSettled } from "solid-js"
import { Button } from "./button"
import { flipKeyed } from "@/lib/sodium-flip"
import { Input, InputClear, InputGroup } from "./input"
import {
  dealStages,
  dealSearch,
  dealTotal,
  dealMoney,
  dealInitials,
  type Deal,
  type DealPipelineProps,
} from "@/lib/sodium-crm-deals"
import "./deal-pipeline.css"

export type { Deal, DealPipelineProps, DealStage } from "@/lib/sodium-crm-deals"

export function DealPipeline(props: DealPipelineProps) {
  const [query, setQuery] = createSignal("")
  const [mine, setMine] = createSignal(false)
  const [announcement, setAnnouncement] = createSignal("")
  const deals = createMemo(() => dealSearch(props.deals, query(), mine() ? props.currentOwner : undefined))
  const total = createMemo(() => dealTotal(deals()))
  const won = createMemo(() => dealTotal(deals(), "won"))
  const money = (amount: number) => dealMoney(amount, props.currency)
  const amounts = (stage: Deal["stage"]) => dealTotal(deals(), stage)

  let root: HTMLElement | undefined
  function move(deal: Deal, next: Deal["stage"]) {
    const active = root?.ownerDocument.activeElement
    const restoreFocus = active instanceof HTMLElement && active.dataset.sdDealAction === deal.id
    flipKeyed(root, "[data-sd-deal-id]", "data-sd-deal-id", () => {
      props.onMove?.(deal.id, next)
      return true
    })
    setAnnouncement(`${deal.name} move requested to ${dealStages.find((stage) => stage.id === next)?.label}.`)
    if (restoreFocus)
      onSettled(() => {
        Array.from(root?.querySelectorAll<HTMLButtonElement>("[data-sd-deal-action]") ?? [])
          .find((button) => button.dataset.sdDealAction === deal.id)
          ?.focus()
      })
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
              stroke-width="1.5"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <circle cx="8.5" cy="8.5" r="4.5" />
              <path d="m12 12 4 4" />
            </svg>
            <Input
              aria-label="Search deals"
              type="search"
              placeholder="Search deals"
              value={query()}
              onValueChange={setQuery}
            />
            <InputClear aria-label="Clear deal search" />
          </InputGroup>
          <Show when={props.currentOwner}>
            <div data-slot="deal-pipeline-filters" role="group" aria-label="Deal owner">
              <Button
                variant={mine() ? "ghost" : "secondary"}
                size="sm"
                aria-pressed={mine() ? "false" : "true"}
                onClick={() => setMine(false)}
              >
                All deals
              </Button>
              <Button
                variant={mine() ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={mine() ? "true" : "false"}
                onClick={() => setMine(true)}
              >
                My deals
              </Button>
            </div>
          </Show>
        </div>
      </div>
      <div data-slot="deal-pipeline-summary" aria-label="Pipeline totals">
        <div>
          <span>Open pipeline</span>
          <strong>{money(total() - won())}</strong>
        </div>
        <div>
          <span>Won value</span>
          <strong>{money(won())}</strong>
        </div>
        <div>
          <span>Opportunities</span>
          <strong>{deals().length}</strong>
        </div>
      </div>
      <div data-slot="deal-pipeline-board">
        <For each={dealStages}>
          {(stage) => {
            const items = createMemo(() => deals().filter((deal) => deal.stage === stage.id))
            return (
              <section data-slot="deal-pipeline-stage" data-stage={stage.id} aria-label={stage.label}>
                <div data-slot="deal-pipeline-stage-head">
                  <div data-slot="deal-pipeline-stage-label">
                    <span data-sd-deal-dot="" aria-hidden="true" />
                    <h3 data-slot="deal-pipeline-stage-title">{stage.label}</h3>
                    <span data-sd-deal-count="">{items().length}</span>
                  </div>
                  <strong data-sd-deal-stage-value="">{money(amounts(stage.id))}</strong>
                  <div data-slot="deal-pipeline-track" aria-hidden="true">
                    <span
                      style={{ "--sd-deal-share": Math.max(0, Math.min(1, total() ? amounts(stage.id) / total() : 0)) }}
                    />
                  </div>
                </div>
                <div data-slot="deal-pipeline-cards">
                  <For each={items()} fallback={<p data-slot="deal-pipeline-empty">No deals</p>}>
                    {(deal) => (
                      <article data-slot="deal-pipeline-card" data-sd-deal-id={deal.id} aria-label={deal.name}>
                        <div data-slot="deal-pipeline-card-name">
                          <strong>{deal.name}</strong>
                          <span>{deal.company}</span>
                        </div>
                        <strong data-slot="deal-pipeline-card-value">{money(deal.value)}</strong>
                        <div data-slot="deal-pipeline-card-foot">
                          <span data-sd-deal-avatar="" aria-label={deal.owner} role="img">
                            {dealInitials(deal.owner)}
                          </span>
                          <span data-sd-deal-due="">{deal.due}</span>
                          <Show when={props.onMove}>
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
                                stroke-width="1.5"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                aria-hidden="true"
                              >
                                <Show when={stage.id === "won"} fallback={<path d="M4 10h11m-4-4 4 4-4 4" />}>
                                  <path d="M16 10H5m4-4-4 4 4 4" />
                                </Show>
                              </svg>
                            </Button>
                          </Show>
                        </div>
                      </article>
                    )}
                  </For>
                </div>
              </section>
            )
          }}
        </For>
      </div>
      <span data-sd-deal-sr="" role="status" aria-live="polite">
        {announcement()}
      </span>
    </section>
  )
}
