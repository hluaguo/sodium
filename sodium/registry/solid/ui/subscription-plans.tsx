import { createMemo, createSignal, createUniqueId, For, Show } from "solid-js"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { Checkbox, CheckboxGroup } from "./checkbox"
import { Radio, RadioGroup } from "./radio"
import { Toggle, ToggleGroup } from "./toggle"
import {
  planAddOnStatus,
  planAnnualSavings,
  planChangeLabel,
  planCycleNoun,
  planCycles,
  planDefault,
  planMoney,
  planMoneyParts,
  planPerMonth,
  planQuote,
  type BillingCycle,
  type PlanSelection,
  type SubscriptionPlansProps,
} from "@/lib/sodium-subscription-plans"
import "./subscription-plans.css"

export type {
  BillingCycle,
  PlanAddOn,
  PlanChange,
  PlanFeature,
  PlanLine,
  PlanPrice,
  PlanQuote,
  PlanSelection,
  SubscriptionPlan,
  SubscriptionPlansProps,
} from "@/lib/sodium-subscription-plans"

/**
 * Compare plans and billing cycles with every price spelled out, pick optional
 * add-ons, and confirm a reviewed quote. Nothing is preselected beyond the
 * current plan, annual savings are computed rather than claimed, and the block
 * never takes payment: `onConfirm` hands the quote to the application.
 */
export function SubscriptionPlans(props: SubscriptionPlansProps) {
  const id = createUniqueId()
  const [inner, setInner] = createSignal<PlanSelection>(
    () => props.defaultValue ?? planDefault(props.plans, props.current),
  )
  const selection = createMemo(() => props.value ?? inner())
  const quote = createMemo(() => planQuote(props.plans, props.addOns ?? [], selection(), props.current))
  const index = createMemo(() =>
    Math.max(
      0,
      props.plans.findIndex((plan) => plan.id === quote().planId),
    ),
  )
  const money = (amount: number) => planMoney(amount, props.currency, props.locale)
  const parts = (amount: number) => planMoneyParts(amount, props.currency, props.locale)
  const noun = createMemo(() => planCycleNoun(quote().cycle))
  const delta = createMemo(() =>
    quote().currentPerMonth === undefined ? 0 : quote().perMonth - quote().currentPerMonth!,
  )
  const extraSavings = createMemo(() =>
    quote().cycle === "monthly"
      ? planAnnualSavings(
          [
            props.plans.find((plan) => plan.id === quote().planId)?.price,
            ...(props.addOns ?? []).filter((addOn) => quote().addOnIds.includes(addOn.id)).map((addOn) => addOn.price),
          ].reduce<{ monthly: number; annual: number }>(
            (total, price) => ({
              monthly: total.monthly + (price?.monthly ?? 0),
              annual: total.annual + (price?.annual ?? 0),
            }),
            { monthly: 0, annual: 0 },
          ),
        )
      : 0,
  )

  function update(next: Partial<PlanSelection>) {
    const value = { ...selection(), ...next }
    if (props.value === undefined) setInner(value)
    props.onValueChange?.(value)
  }
  function toggleAddOns(values: string[]) {
    const plan = quote().planId
    update({
      addOnIds: values.filter((value) =>
        props.addOns?.some((addOn) => addOn.id === value && planAddOnStatus(addOn, plan) === "available"),
      ),
    })
  }

  return (
    <section data-slot="subscription-plans" data-sodium-block="" aria-labelledby={`${id}-title`}>
      <header data-slot="subscription-plans-header">
        <h2 id={`${id}-title`} data-slot="subscription-plans-title">
          {props.label ?? "Plans"}
        </h2>
        <ToggleGroup
          data-sd-plans-cycle=""
          variant="outline"
          size="sm"
          aria-label="Billing cycle"
          deselectable={false}
          value={[quote().cycle]}
          onValueChange={(value) => {
            if (value[0]) update({ cycle: value[0] as BillingCycle })
          }}
        >
          <For each={planCycles}>
            {(cycle) => (
              <Toggle value={cycle.value} size="sm">
                {cycle.label}
              </Toggle>
            )}
          </For>
        </ToggleGroup>
      </header>

      <RadioGroup
        data-sd-plans-options=""
        orientation="horizontal"
        aria-label="Plan"
        value={quote().planId}
        style={{ "--sd-plan-index": index(), "--sd-plan-count": Math.max(1, props.plans.length) }}
        onValueChange={(value) => {
          if (typeof value === "string") update({ planId: value })
        }}
      >
        <span data-sd-plans-indicator="" aria-hidden="true" />
        <For each={props.plans}>
          {(plan) => {
            const perMonth = () => planPerMonth(plan.price, quote().cycle)
            const savings = () => planAnnualSavings(plan.price)
            return (
              <label
                data-slot="subscription-plans-plan"
                data-selected={plan.id === quote().planId ? "" : undefined}
                data-current={plan.id === props.current?.planId ? "" : undefined}
              >
                <span data-sd-plans-plan-head="">
                  <Radio value={plan.id} aria-label={plan.name} aria-describedby={`${id}-${plan.id}`} />
                  <strong data-sd-plans-plan-name="">{plan.name}</strong>
                  <Show when={plan.id === props.current?.planId}>
                    <span data-sd-plans-current="">Current</span>
                  </Show>
                </span>
                <Show when={plan.summary}>
                  <span data-sd-plans-plan-summary="">{plan.summary}</span>
                </Show>
                <span data-sd-plans-price="">
                  <AnimatedNumber
                    value={perMonth()}
                    fractionDigits={parts(perMonth()).fractionDigits}
                    locale={props.locale}
                    prefix={parts(perMonth()).prefix}
                    suffix={parts(perMonth()).suffix}
                    label={`${plan.name} price per month`}
                  />
                  <span>/ month</span>
                </span>
                <span
                  data-sd-plans-billing=""
                  data-sd-plans-sr={quote().cycle === "monthly" ? "" : undefined}
                  id={`${id}-${plan.id}`}
                >
                  {quote().cycle === "annual"
                    ? `${money(plan.price.annual)} billed yearly${savings() > 0 ? ` · saves ${money(savings())}` : ""}`
                    : `${money(plan.price.monthly)} billed monthly`}
                </span>
              </label>
            )
          }}
        </For>
      </RadioGroup>

      <div data-slot="subscription-plans-body">
        <div data-slot="subscription-plans-compare" role="region" aria-labelledby={`${id}-compare`} tabindex="0">
          <table>
            <caption id={`${id}-compare`}>Feature comparison</caption>
            <thead>
              <tr>
                <th scope="col">
                  <span data-sd-plans-sr="">Feature</span>
                </th>
                <For each={props.plans}>
                  {(plan) => (
                    <th scope="col" data-selected={plan.id === quote().planId ? "" : undefined}>
                      {plan.name}
                    </th>
                  )}
                </For>
              </tr>
            </thead>
            <tbody>
              <For each={props.features}>
                {(feature) => (
                  <tr>
                    <th scope="row">{feature.label}</th>
                    <For each={props.plans}>
                      {(plan) => {
                        const value = () => plan.features[feature.id]
                        return (
                          <td
                            data-selected={plan.id === quote().planId ? "" : undefined}
                            data-included={value() ? "" : undefined}
                          >
                            <Show
                              when={value()}
                              fallback={
                                <>
                                  <span aria-hidden="true">—</span>
                                  <span data-sd-plans-sr="">Not included</span>
                                </>
                              }
                            >
                              <Show
                                when={typeof value() === "string"}
                                fallback={
                                  <>
                                    <svg
                                      viewBox="0 0 16 16"
                                      fill="none"
                                      stroke="currentColor"
                                      stroke-width="1.5"
                                      stroke-linecap="round"
                                      stroke-linejoin="round"
                                      aria-hidden="true"
                                    >
                                      <path d="m3.5 8.5 3 3 6-7" />
                                    </svg>
                                    <span data-sd-plans-sr="">Included</span>
                                  </>
                                }
                              >
                                {value() as string}
                              </Show>
                            </Show>
                          </td>
                        )
                      }}
                    </For>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>

        <aside data-slot="subscription-plans-summary" aria-labelledby={`${id}-summary`}>
          <h3 id={`${id}-summary`} data-sd-plans-summary-title="">
            {quote().planName} · {quote().cycle === "annual" ? "Annual" : "Monthly"}
          </h3>
          <Show when={props.addOns?.length}>
            <CheckboxGroup
              data-sd-plans-addons=""
              aria-label="Add-ons"
              value={[
                ...quote().addOnIds,
                ...(props.addOns ?? [])
                  .filter((addOn) => planAddOnStatus(addOn, quote().planId) === "included")
                  .map((addOn) => addOn.id),
              ]}
              onValueChange={toggleAddOns}
            >
              <For each={props.addOns ?? []}>
                {(addOn) => {
                  const status = () => planAddOnStatus(addOn, quote().planId)
                  return (
                    <label
                      data-slot="subscription-plans-addon"
                      data-status={status()}
                      data-checked={quote().addOnIds.includes(addOn.id) ? "" : undefined}
                    >
                      <Checkbox
                        value={addOn.id}
                        aria-label={addOn.label}
                        aria-describedby={`${id}-addon-${addOn.id}`}
                        disabled={status() !== "available"}
                      />
                      <span data-sd-plans-addon-main="">
                        <span data-sd-plans-addon-name="">{addOn.label}</span>
                        <span data-sd-plans-addon-note="" id={`${id}-addon-${addOn.id}`}>
                          {status() === "included"
                            ? `Included in ${quote().planName}`
                            : status() === "unavailable"
                              ? `Not available on ${quote().planName}`
                              : `${money(addOn.price[quote().cycle])} per ${noun()}${addOn.description ? ` · ${addOn.description}` : ""}`}
                        </span>
                      </span>
                    </label>
                  )
                }}
              </For>
            </CheckboxGroup>
          </Show>

          <dl data-slot="subscription-plans-lines">
            <For each={quote().lines}>
              {(line) => (
                <div data-sd-plans-line="">
                  <dt>{line.label}</dt>
                  <dd>{money(line.amount)}</dd>
                </div>
              )}
            </For>
            <div data-sd-plans-total="">
              <dt>Total per {noun()}</dt>
              <dd>
                <AnimatedNumber
                  value={quote().total}
                  fractionDigits={parts(quote().total).fractionDigits}
                  locale={props.locale}
                  prefix={parts(quote().total).prefix}
                  suffix={parts(quote().total).suffix}
                  label={`Total per ${noun()}`}
                />
              </dd>
            </div>
            <Show when={props.current && quote().change !== "none"}>
              <div data-sd-plans-delta="" data-change={quote().change}>
                <dt>
                  {planChangeLabel[quote().change]} from {money(quote().currentPerMonth ?? 0)} / month
                </dt>
                <dd>
                  {delta() > 0 ? "+" : delta() < 0 ? "−" : ""}
                  {money(Math.abs(delta()))} / month
                </dd>
              </div>
            </Show>
          </dl>
          <p data-sd-plans-note="">
            {quote().cycle === "annual"
              ? `Equals ${money(quote().perMonth)} per month${quote().annualSavings > 0 ? `, ${money(quote().annualSavings)} less than monthly billing over a year` : ""}.`
              : extraSavings() > 0
                ? `Annual billing would cost ${money(extraSavings())} less over a year.`
                : "Billed every month."}
            <Show when={props.terms}> {props.terms}</Show>
          </p>
          <div data-slot="subscription-plans-actions">
            <Show when={props.current && quote().change !== "none"}>
              <Button size="sm" variant="ghost" onClick={() => update({ ...props.current! })}>
                Keep current plan
              </Button>
            </Show>
            <Button
              data-sd-plans-confirm=""
              size="sm"
              disabled={!quote().planId || quote().change === "none" || !props.onConfirm}
              pendingAnnouncement="Confirming plan"
              onClick={() => props.onConfirm?.(quote())}
            >
              {quote().change === "none" ? "Current plan" : "Confirm plan"}
            </Button>
          </div>
          <Show when={props.message}>
            <p data-slot="subscription-plans-message" role="status">
              {props.message}
            </p>
          </Show>
        </aside>
      </div>
    </section>
  )
}
