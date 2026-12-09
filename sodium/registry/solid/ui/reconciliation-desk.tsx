import { createMemo, createSignal, createUniqueId, For, Show } from "solid-js"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { Checkbox, CheckboxGroup } from "./checkbox"
import { Toggle, ToggleGroup } from "./toggle"
import {
  reconCandidates,
  reconDate,
  reconDifference,
  reconDifferenceLabel,
  reconMoney,
  reconMoneyParts,
  reconOpenInvoices,
  reconState,
  reconSuggest,
  reconTotal,
  reconWithin,
  type ReconFilter,
  type ReconMatch,
  type ReconTransaction,
  type ReconciliationDeskProps,
} from "@/lib/sodium-reconciliation"
import "./reconciliation-desk.css"

export type {
  ReconCandidate,
  ReconFilter,
  ReconInvoice,
  ReconMatch,
  ReconTransaction,
  ReconciliationDeskProps,
} from "@/lib/sodium-reconciliation"

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  !!value && typeof (value as PromiseLike<unknown>).then === "function"

/**
 * Pair cleared transactions with open invoices. The desk proposes the likeliest
 * invoices, compares the totals side by side, and only confirms a pairing that
 * balances within the tolerance. Confirmed matches can be undone.
 */
export function ReconciliationDesk(props: ReconciliationDeskProps) {
  const id = createUniqueId()
  const [inner, setInner] = createSignal<readonly ReconMatch[]>(() => props.defaultMatches ?? [])
  const [filter, setFilter] = createSignal<ReconFilter>("open")
  const [active, setActive] = createSignal<string | null>(null)
  const [picks, setPicks] = createSignal<Record<string, readonly string[]>>({})
  const [announcement, setAnnouncement] = createSignal("")
  let root: HTMLElement | undefined

  const matches = createMemo(() => props.matches ?? inner())
  const matchFor = (transactionId: string) => matches().find((match) => match.transactionId === transactionId)
  const openTransactions = createMemo(() => props.transactions.filter((item) => !matchFor(item.id)))
  const matchedTransactions = createMemo(() => props.transactions.filter((item) => matchFor(item.id)))
  const visible = createMemo(() => (filter() === "open" ? openTransactions() : matchedTransactions()))
  const current = createMemo(() => visible().find((item) => item.id === active()) ?? visible()[0])
  const currentMatch = createMemo(() => current() && matchFor(current()!.id))
  const openInvoices = createMemo(() => reconOpenInvoices(props.invoices, matches()))
  const candidates = createMemo(() =>
    current() && !currentMatch() ? reconCandidates(current()!, openInvoices(), props.tolerance) : [],
  )
  const reasons = createMemo(() => new Map(candidates().map((item) => [item.invoice.id, item.reasons])))
  const suggested = createMemo(() => (current() ? reconSuggest(current()!, candidates(), props.tolerance) : []))
  const picked = createMemo(() =>
    current()
      ? (picks()[current()!.id] ?? suggested()).filter((id) => openInvoices().some((invoice) => invoice.id === id))
      : [],
  )
  const compared = createMemo(() => currentMatch()?.invoiceIds ?? picked())
  const selectedTotal = createMemo(() => reconTotal(props.invoices, compared()))
  const difference = createMemo(() => (current() ? reconDifference(current()!, props.invoices, compared()) : 0))
  const state = createMemo(() => reconState(difference(), props.tolerance, !compared().length))
  const canConfirm = createMemo(
    () => !!current() && !currentMatch() && picked().length > 0 && reconWithin(difference(), props.tolerance),
  )
  const unreconciled = createMemo(() => openTransactions().reduce((sum, item) => sum + item.amount, 0))
  const scale = createMemo(() => Math.max(Math.abs(current()?.amount ?? 0), Math.abs(selectedTotal()), 1))
  const money = (amount: number) => reconMoney(amount, props.currency, props.locale)
  const parts = createMemo(() => reconMoneyParts(props.currency, props.locale))

  function commit(next: ReconMatch[]) {
    if (props.matches === undefined) setInner(next)
    props.onMatchesChange?.(next)
  }
  function focus(selector: string) {
    requestAnimationFrame(() => root?.querySelector<HTMLElement>(selector)?.focus())
  }
  function settle(result: unknown, done: () => void, failure: string) {
    if (!isThenable(result)) return done()
    return Promise.resolve(result).then(done, () => setAnnouncement(failure))
  }

  function confirm() {
    const transaction = current()
    if (!transaction || !canConfirm()) return
    const order = props.invoices.map((invoice) => invoice.id)
    const match: ReconMatch = {
      transactionId: transaction.id,
      invoiceIds: [...picked()].sort((a, b) => order.indexOf(a) - order.indexOf(b)),
      difference: difference(),
    }
    const queue = openTransactions()
    const index = queue.findIndex((item) => item.id === transaction.id)
    const next = queue[index + 1] ?? queue[index - 1]
    const all = matches()
    return settle(
      props.onConfirm?.(match),
      () => {
        commit([...all.filter((item) => item.transactionId !== transaction.id), match])
        setActive(next?.id ?? null)
        setAnnouncement(
          `Matched ${transaction.description} to ${match.invoiceIds.length === 1 ? "1 invoice" : `${match.invoiceIds.length} invoices`}.`,
        )
        focus(next ? "[data-sd-recon-confirm]" : "[data-sd-recon-row][aria-current]")
      },
      `Could not match ${transaction.description}.`,
    )
  }

  function undo(transaction: ReconTransaction) {
    const match = matchFor(transaction.id)
    if (!match) return
    const all = matches()
    const saved = picks()
    return settle(
      props.onUndo?.(match),
      () => {
        commit(all.filter((item) => item !== match))
        setPicks({ ...saved, [transaction.id]: [...match.invoiceIds] })
        setFilter("open")
        setActive(transaction.id)
        setAnnouncement(`Undid match for ${transaction.description}.`)
        focus("[data-sd-recon-confirm]")
      },
      `Could not undo ${transaction.description}.`,
    )
  }

  return (
    <section ref={root} data-slot="reconciliation-desk" data-sodium-block="" aria-labelledby={`${id}-title`}>
      <header data-slot="reconciliation-desk-header">
        <h2 id={`${id}-title`} data-slot="reconciliation-desk-title">
          {props.label ?? "Reconciliation"}
        </h2>
        <div data-slot="reconciliation-desk-progress">
          <span data-sd-recon-progress-text="">
            {matchedTransactions().length} of {props.transactions.length} matched
          </span>
          <span data-sd-recon-unreconciled="">
            <AnimatedNumber
              value={unreconciled()}
              fractionDigits={2}
              locale={props.locale}
              prefix={parts().prefix}
              suffix={parts().suffix}
              label="Unreconciled amount"
            />
            <span>unreconciled</span>
          </span>
          <span data-sd-recon-track="" aria-hidden="true">
            <span
              style={{
                "--sd-recon-share": props.transactions.length
                  ? matchedTransactions().length / props.transactions.length
                  : 0,
              }}
            />
          </span>
        </div>
      </header>

      <div data-slot="reconciliation-desk-body">
        <div data-slot="reconciliation-desk-queue">
          <ToggleGroup
            data-sd-recon-filters=""
            variant="ghost"
            size="sm"
            aria-label="Show transactions"
            deselectable={false}
            value={[filter()]}
            onValueChange={(value) => {
              if (value[0]) {
                setFilter(value[0] as ReconFilter)
                setActive(null)
              }
            }}
          >
            <Toggle value="open" size="sm">
              To match<span data-sd-recon-count="">{openTransactions().length}</span>
            </Toggle>
            <Toggle value="matched" size="sm">
              Matched<span data-sd-recon-count="">{matchedTransactions().length}</span>
            </Toggle>
          </ToggleGroup>
          <ul data-slot="reconciliation-desk-transactions" aria-label="Transactions">
            <For
              each={visible()}
              keyed={(item) => item.id}
              fallback={
                <li data-slot="reconciliation-desk-empty">
                  {filter() === "open" ? "Everything is matched" : "No matches yet"}
                </li>
              }
            >
              {(item) => {
                const isActive = () => current()?.id === item().id
                const match = () => matchFor(item().id)
                return (
                  <li
                    data-slot="reconciliation-desk-transaction"
                    data-matched={match() ? "" : undefined}
                    data-active={isActive() ? "" : undefined}
                  >
                    <Button
                      data-sd-recon-row=""
                      variant="ghost"
                      aria-label={item().description}
                      aria-describedby={`${id}-${item().id}`}
                      aria-current={isActive() ? "true" : undefined}
                      onClick={() => setActive(item().id)}
                    >
                      <span data-sd-recon-row-main="">
                        <span data-sd-recon-row-name="">{item().description}</span>
                        <span data-sd-recon-row-meta="">
                          {reconDate(item().date, props.locale)}
                          <Show when={match()}>
                            {(found) => (
                              <>
                                {" "}
                                ·{" "}
                                {found()
                                  .invoiceIds.map(
                                    (value) => props.invoices.find((invoice) => invoice.id === value)?.number ?? value,
                                  )
                                  .join(", ")}
                              </>
                            )}
                          </Show>
                        </span>
                      </span>
                      <span data-sd-recon-row-amount="">{money(item().amount)}</span>
                      <span
                        data-sd-recon-sr=""
                        id={`${id}-${item().id}`}
                      >{`${money(item().amount)}, ${reconDate(item().date, props.locale)}${match() ? ", matched" : ""}`}</span>
                    </Button>
                  </li>
                )
              }}
            </For>
          </ul>
        </div>

        <div data-slot="reconciliation-desk-detail">
          <Show
            when={current()}
            keyed
            fallback={
              <p data-slot="reconciliation-desk-empty">
                {filter() === "open" ? "Every transaction is matched." : "Confirmed matches appear here."}
              </p>
            }
          >
            {(transaction) => (
              <article data-sd-recon-detail="" data-state={state()} aria-labelledby={`${id}-detail`}>
                <div data-slot="reconciliation-desk-transaction-head">
                  <div>
                    <h3 id={`${id}-detail`} data-sd-recon-detail-title="">
                      {transaction.description}
                    </h3>
                    <p data-sd-recon-detail-meta="">
                      {reconDate(transaction.date, props.locale)}
                      <Show when={transaction.reference}>
                        {(reference) => (
                          <>
                            {" "}
                            · <span data-sd-recon-ref="">{reference()}</span>
                          </>
                        )}
                      </Show>
                    </p>
                  </div>
                  <strong data-sd-recon-detail-amount="">{money(transaction.amount)}</strong>
                </div>

                <dl data-slot="reconciliation-desk-compare" aria-label="Comparison">
                  <div data-sd-recon-measure="transaction">
                    <dt>Received</dt>
                    <dd>{money(transaction.amount)}</dd>
                    <span data-sd-recon-bar="" aria-hidden="true">
                      <span style={{ "--sd-recon-share": Math.abs(transaction.amount) / scale() }} />
                    </span>
                  </div>
                  <div data-sd-recon-measure="invoices">
                    <dt>{compared().length === 1 ? "1 invoice" : `${compared().length} invoices`}</dt>
                    <dd>
                      <AnimatedNumber
                        value={selectedTotal()}
                        fractionDigits={2}
                        locale={props.locale}
                        prefix={parts().prefix}
                        suffix={parts().suffix}
                        label="Invoice total"
                      />
                    </dd>
                    <span data-sd-recon-bar="" aria-hidden="true">
                      <span style={{ "--sd-recon-share": Math.abs(selectedTotal()) / scale() }} />
                    </span>
                  </div>
                  <div data-sd-recon-result="" data-state={state()}>
                    <dt>Difference</dt>
                    <dd aria-live="polite">
                      <span data-sd-recon-glyph="" aria-hidden="true">
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="1.5"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        >
                          <Show when={state() === "balanced" || state() === "tolerance"} fallback={<path d="M4 8h8" />}>
                            <path d="m3.5 8.5 3 3 6-7" />
                          </Show>
                        </svg>
                      </span>
                      {state() === "empty"
                        ? "Choose invoices"
                        : reconDifferenceLabel(difference(), props.currency, props.locale)}
                    </dd>
                  </div>
                </dl>

                <Show
                  when={currentMatch()}
                  fallback={
                    <>
                      <CheckboxGroup
                        data-sd-recon-invoices=""
                        aria-label="Open invoices"
                        value={[...picked()]}
                        onValueChange={(value) => setPicks({ ...picks(), [transaction.id]: value })}
                      >
                        <For
                          each={candidates().map((item) => item.invoice)}
                          keyed={(invoice) => invoice.id}
                          fallback={<p data-slot="reconciliation-desk-empty">No open invoices</p>}
                        >
                          {(invoice) => (
                            <label
                              data-slot="reconciliation-desk-invoice"
                              data-checked={picked().includes(invoice().id) ? "" : undefined}
                              data-suggested={suggested().includes(invoice().id) ? "" : undefined}
                            >
                              <Checkbox
                                value={invoice().id}
                                aria-label={invoice().number}
                                aria-describedby={`${id}-inv-${invoice().id}`}
                              />
                              <span data-sd-recon-invoice-main="">
                                <span data-sd-recon-invoice-number="">{invoice().number}</span>
                                <span data-sd-recon-invoice-meta="" id={`${id}-inv-${invoice().id}`}>
                                  {invoice().customer} · {reconDate(invoice().issued, props.locale)}
                                  <span data-sd-recon-sr="">, {money(invoice().amount)}</span>
                                </span>
                                <Show when={reasons().get(invoice().id)?.length}>
                                  <span data-sd-recon-reasons="">{reasons().get(invoice().id)!.join(" · ")}</span>
                                </Show>
                              </span>
                              <span data-sd-recon-invoice-amount="" aria-hidden="true">
                                {money(invoice().amount)}
                              </span>
                            </label>
                          )}
                        </For>
                      </CheckboxGroup>
                      <div data-slot="reconciliation-desk-actions">
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={!picked().length}
                          onClick={() => setPicks({ ...picks(), [transaction.id]: [] })}
                        >
                          Clear selection
                        </Button>
                        <Button
                          data-sd-recon-confirm=""
                          size="sm"
                          disabled={!canConfirm()}
                          pendingAnnouncement="Confirming match"
                          onClick={confirm}
                        >
                          Confirm match
                        </Button>
                      </div>
                    </>
                  }
                >
                  {(match) => (
                    <>
                      <ul data-slot="reconciliation-desk-matched" aria-label="Matched invoices">
                        <For
                          each={match().invoiceIds.flatMap((value) =>
                            props.invoices.filter((invoice) => invoice.id === value),
                          )}
                        >
                          {(invoice) => (
                            <li>
                              <span data-sd-recon-invoice-main="">
                                <span data-sd-recon-invoice-number="">{invoice.number}</span>
                                <span data-sd-recon-invoice-meta="">
                                  {invoice.customer} · {reconDate(invoice.issued, props.locale)}
                                </span>
                              </span>
                              <span data-sd-recon-invoice-amount="">{money(invoice.amount)}</span>
                            </li>
                          )}
                        </For>
                      </ul>
                      <div data-slot="reconciliation-desk-actions">
                        <Button
                          data-sd-recon-undo=""
                          size="sm"
                          variant="outline"
                          pendingAnnouncement="Undoing match"
                          onClick={() => undo(transaction)}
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
                            <path d="M5.5 4 3 6.5 5.5 9" />
                            <path d="M3 6.5h6.5a3.5 3.5 0 0 1 0 7H7" />
                          </svg>
                          Undo match
                        </Button>
                      </div>
                    </>
                  )}
                </Show>
              </article>
            )}
          </Show>
        </div>
      </div>
      <span data-sd-recon-sr="" role="status" aria-live="polite">
        {announcement()}
      </span>
    </section>
  )
}
