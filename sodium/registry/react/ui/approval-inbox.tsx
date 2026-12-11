"use client"
import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select"
import { StatusIndicator } from "@/components/ui/status-indicator"
import type { Request, Decision } from "@/lib/sodium-approval-inbox"
import "./block-layout.css"
import "./approval-inbox.css"

export type { Request } from "@/lib/sodium-approval-inbox"

function useBlockState<T>(initial: () => T) {
  const [value, set] = useState(initial)
  return [() => value, set] as const
}

export type ApprovalInboxProps = {
  initialRequests?: Request[]
  onDecision?: (id: string, decision: "approved" | "rejected") => void
}
const filters = [
  { value: "all", label: "All requests" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
]

export function ApprovalInbox(props: ApprovalInboxProps = {}) {
  const [items, setItems] = useBlockState(() => props.initialRequests ?? [])
  const [filter, setFilter] = useBlockState(() => "all")
  const [query, setQuery] = useBlockState(() => "")
  const [selected, setSelected] = useBlockState(() => "")
  const [acknowledged, setAcknowledged] = useBlockState(() => "")
  const root = useRef<HTMLElement>(null)

  const visible = () =>
    items().filter(
      (item) =>
        (filter() === "all" || item.state === filter()) &&
        (item.title + " " + item.actor + " " + item.id).toLowerCase().includes(query().toLowerCase()),
    )
  const current = () =>
    items().find((item) => item.id === acknowledged()) ??
    visible().find((item) => item.id === selected()) ??
    visible()[0]
  function select(id: string) {
    setAcknowledged("")
    setSelected(id)
  }
  function next() {
    const others = visible().filter((item) => item.id !== current()?.id)
    const id = (others.find((item) => item.state === "pending") ?? others[0])?.id
    if (!id) return
    select(id)
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("[data-block-decision-title]")?.focus())
  }
  function acknowledge(id: string) {
    setSelected(id)
    setAcknowledged(id)
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("[data-block-decision]")?.focus())
  }
  const pendingCount = () => items().filter((item) => item.state === "pending").length

  function decide(decision: "approved" | "rejected") {
    const item = current()
    if (!item || item.state !== "pending") return
    props.onDecision?.(item.id, decision)
    acknowledge(item.id)
    setItems((old) => old.map((entry) => (entry.id === item.id ? { ...entry, state: decision } : entry)))
  }

  const tone = (state: Decision) => (state === "pending" ? "warning" : state === "approved" ? "success" : "error")

  return (
    <section ref={root} data-sodium-block="approval-inbox" data-block-shell="" aria-label="Approval inbox">
      <header data-block-topbar="">
        <div data-block-title-group="">
          <h2>Approval inbox</h2>
          <span data-block-xs="">{pendingCount()} pending</span>
        </div>
        <div data-block-actions="">
          <div data-block-select="">
            <Select
              items={filters}
              value={filter()}
              onValueChange={(value) => {
                if (value) {
                  setAcknowledged("")
                  setFilter(value)
                }
              }}
            >
              <SelectTrigger aria-label="Request filter" />
              <SelectContent>
                {filters.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Input
            aria-label="Search requests"
            placeholder="Search requests"
            value={query()}
            onValueChange={(value) => {
              setAcknowledged("")
              setQuery(value)
            }}
          />
        </div>
      </header>

      <div data-block-main-side="">
        <div data-block-pane="flush">
          <div data-block-list="">
            {visible().map((item) => (
              <Button
                key={item.id}
                variant="ghost"
                aria-label={"Review " + item.title}
                aria-current={current()?.id === item.id ? "true" : undefined}
                data-current={current()?.id === item.id ? "" : undefined}
                onClick={() => select(item.id)}
              >
                <span data-block-compact="">
                  <strong>{item.title}</strong>
                  <span data-block-xs="">
                    {item.actor} · {item.time}
                  </span>
                </span>
                <StatusIndicator status={tone(item.state)} label={item.state} />
              </Button>
            ))}
          </div>
          {!visible().length ? (
            <div data-block-pane="">
              <p data-block-muted="">No matching requests.</p>
            </div>
          ) : null}
        </div>

        <aside data-block-pane="rail">
          {current() ? (
            <div data-block-inspector="">
              <div data-block-row="">
                <span data-block-mono="" data-block-xs="">
                  {current()!.id}
                </span>
                <StatusIndicator status={tone(current()!.state)} label={current()!.state} />
              </div>

              <div data-block-compact="">
                <h3 data-block-decision-title="" tabIndex={-1}>
                  {current()!.title}
                </h3>
                <p data-block-muted="">{current()!.detail}</p>
              </div>

              <dl data-block-props="">
                <div data-block-prop="">
                  <dt>Requested by</dt>
                  <dd>
                    {current()!.actor} · {current()!.time}
                  </dd>
                </div>
                {current()!.target ? (
                  <div data-block-prop="">
                    <dt>Target</dt>
                    <dd data-block-mono="">{current()!.target}</dd>
                  </div>
                ) : null}
                {current()!.scope ? (
                  <div data-block-prop="">
                    <dt>Scope</dt>
                    <dd>{current()!.scope}</dd>
                  </div>
                ) : null}
              </dl>

              <div data-block-note={current()!.state === "pending" ? "warning" : ""}>
                <span data-block-xs="">Consequences</span>
                <p data-block-muted="">{current()!.consequences}</p>
              </div>

              {current()!.state === "pending" ? (
                <div data-block-actions="">
                  <Button variant="outline" size="sm" onClick={() => decide("rejected")}>
                    Reject request
                  </Button>
                  <Button
                    size="sm"
                    data-agent-confirm="Approve the selected request and its described consequences."
                    onClick={() => decide("approved")}
                  >
                    Approve request
                  </Button>
                </div>
              ) : (
                <div data-block-compact="">
                  <p role="status" data-block-muted="" data-block-decision="" tabIndex={-1}>
                    {current()!.state === "approved" ? "Request approved." : "Request rejected."}
                  </p>
                  {acknowledged() && visible().some((item) => item.id !== current()!.id) ? (
                    <Button size="sm" variant="outline" onClick={next}>
                      Next request
                    </Button>
                  ) : null}
                </div>
              )}
            </div>
          ) : (
            <p data-block-muted="">Select a request to review.</p>
          )}
        </aside>
      </div>
    </section>
  )
}
