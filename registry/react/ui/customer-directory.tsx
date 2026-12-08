"use client"
import { useState, useRef, useLayoutEffect } from "react"
import { Button } from "./button"
import { Input, InputClear, InputGroup } from "./input"
import {
  customerSearch,
  customerInitials,
  customerStatusLabels,
  customerMoney,
  type Customer,
  type CustomerDirectoryProps,
} from "@/lib/sodium-crm-customers"
import "./customer-directory.css"

export type { Customer, CustomerActivity, CustomerDirectoryProps } from "@/lib/sodium-crm-customers"

function CustomerStatus(props: { status: Customer["status"] }) {
  return (
    <span data-slot="customer-directory-status" data-status={props.status}>
      <span data-sd-customer-dot="" aria-hidden="true" />
      {customerStatusLabels[props.status]}
    </span>
  )
}
function CustomerDetail(props: {
  customer: Customer
  currency?: string
  onFollowUpChange?: CustomerDirectoryProps["onFollowUpChange"]
}) {
  const customer = props.customer
  return (
    <section data-slot="customer-directory-detail" aria-label={customer.name + " details"}>
      <header data-slot="customer-directory-profile">
        <span data-slot="customer-directory-avatar" aria-hidden="true">
          {customerInitials(customer.name)}
        </span>
        <div data-slot="customer-directory-profile-name">
          <h3 data-slot="customer-directory-name">{customer.name}</h3>
          <CustomerStatus status={customer.status} />
        </div>
        {props.onFollowUpChange && (
          <Button
            data-sd-customer-follow-up=""
            variant={customer.followUp ? "primary" : "outline"}
            size="sm"
            onClick={() => props.onFollowUpChange?.(customer.id, !customer.followUp)}
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {customer.followUp ? <path d="m4.5 10 3.5 3.5 7.5-7.5" /> : <path d="M10 5v10M5 10h10" />}
            </svg>
            {customer.followUp ? "Mark followed up" : "Request follow-up"}
          </Button>
        )}
      </header>
      <div data-slot="customer-directory-value">
        <span>Annual value</span>
        <strong>{customerMoney(customer.annualValue, props.currency)}</strong>
      </div>
      <dl data-slot="customer-directory-facts">
        <div>
          <dt>Contact</dt>
          <dd>{customer.contact}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{customer.email}</dd>
        </div>
        <div>
          <dt>Owner</dt>
          <dd>{customer.owner}</dd>
        </div>
        <div>
          <dt>Customer since</dt>
          <dd>{customer.since}</dd>
        </div>
      </dl>
      <section data-slot="customer-directory-activity" aria-label="Recent activity">
        <h4 data-slot="customer-directory-section-title">Recent activity</h4>
        <ol>
          {customer.activity.length === 0 ? (
            <li data-slot="customer-directory-empty">No recorded activity</li>
          ) : (
            customer.activity.map((event) => (
              <li key={event.id} data-slot="customer-directory-event">
                <span data-sd-customer-event-dot="" aria-hidden="true" />
                <div>
                  <strong>{event.title}</strong>
                  {event.detail && <span>{event.detail}</span>}
                </div>
                <span data-sd-customer-date="">{event.date}</span>
              </li>
            ))
          )}
        </ol>
      </section>
    </section>
  )
}

/** Browse accounts, keep a selected detail in context, and manage the follow-up queue. */
export function CustomerDirectory(props: CustomerDirectoryProps) {
  const [query, setQuery] = useState("")
  const [followUpOnly, setFollowUpOnly] = useState(false)
  const [selectedId, setSelectedId] = useState(props.defaultSelectedId)
  const visible = customerSearch(props.customers, query, followUpOnly)
  const selected = visible.find((customer) => customer.id === selectedId) ?? visible[0]
  const followUpCount = props.customers.filter((customer) => customer.followUp).length
  const root = useRef<HTMLElement>(null)
  const restoreFocus = useRef(false)
  useLayoutEffect(() => {
    if (restoreFocus.current && root.current?.ownerDocument.activeElement === root.current?.ownerDocument.body)
      root.current?.querySelector<HTMLButtonElement>("[data-sd-follow-up-filter]")?.focus()
    restoreFocus.current = false
  }, [props.customers, selected?.id])
  function followUpChange(id: string, required: boolean) {
    const active = root.current?.ownerDocument.activeElement
    restoreFocus.current = !!(followUpOnly && !required && active?.hasAttribute("data-sd-customer-follow-up"))
    props.onFollowUpChange?.(id, required)
  }

  return (
    <section ref={root} data-slot="customer-directory" data-sodium-block="" aria-label="Customer directory">
      <header data-slot="customer-directory-header">
        <h2 data-slot="customer-directory-title">
          Customers <span>{props.customers.length}</span>
        </h2>
        <InputGroup>
          <svg
            data-sd-customer-search=""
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
            type="search"
            aria-label="Search customers"
            placeholder="Search customers"
            value={query}
            onValueChange={setQuery}
          />
          <InputClear aria-label="Clear customer search" />
        </InputGroup>
      </header>
      <div data-slot="customer-directory-layout">
        <div data-slot="customer-directory-list-pane">
          <div data-slot="customer-directory-filters" role="group" aria-label="Customer filters">
            <Button
              variant={followUpOnly ? "ghost" : "secondary"}
              size="sm"
              aria-pressed={followUpOnly ? "false" : "true"}
              onClick={() => setFollowUpOnly(false)}
            >
              All customers
            </Button>
            <Button
              variant={followUpOnly ? "secondary" : "ghost"}
              size="sm"
              aria-pressed={followUpOnly ? "true" : "false"}
              aria-label="Needs follow-up"
              data-sd-follow-up-filter=""
              onClick={() => setFollowUpOnly(true)}
            >
              Follow-up <span data-sd-customer-count="">{followUpCount}</span>
            </Button>
          </div>
          <ul data-slot="customer-directory-list" aria-label="Customer accounts">
            {visible.length === 0 ? (
              <li data-slot="customer-directory-empty">No matching customers</li>
            ) : (
              visible.map((customer) => (
                <li key={customer.id}>
                  <Button
                    data-sd-customer-row=""
                    variant="ghost"
                    aria-label={"Open " + customer.name}
                    aria-pressed={selected?.id === customer.id ? "true" : "false"}
                    onClick={() => {
                      setSelectedId(customer.id)
                      props.onSelect?.(customer.id)
                    }}
                  >
                    <span data-slot="customer-directory-avatar" aria-hidden="true">
                      {customerInitials(customer.name)}
                    </span>
                    <span data-slot="customer-directory-row-name">
                      <strong>{customer.name}</strong>
                      <span>{customer.contact}</span>
                    </span>
                    <CustomerStatus status={customer.status} />
                    {customer.followUp && (
                      <span data-sd-customer-due="" aria-label="Follow-up needed">
                        •
                      </span>
                    )}
                  </Button>
                </li>
              ))
            )}
          </ul>
        </div>
        {selected ? (
          <CustomerDetail
            key={selected.id}
            customer={selected}
            currency={props.currency}
            onFollowUpChange={props.onFollowUpChange ? followUpChange : undefined}
          />
        ) : (
          <div data-slot="customer-directory-placeholder">No customer selected</div>
        )}
      </div>
    </section>
  )
}
