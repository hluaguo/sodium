import { createMemo, createSignal, For, Match, Show, Switch } from "solid-js"
import { AnimatedNumber } from "./animated-number"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { HoldToConfirm } from "./hold-to-confirm"
import { StatusGlyph } from "./status-glyph"
import "./approval-request.css"

export type ApprovalTier = "read" | "write" | "destructive"
export type ApprovalDecision = "approved" | "denied"

function TierIcon(props: { tier: ApprovalTier }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <Switch>
        <Match when={props.tier === "read"}>
          <path d="M1.75 8S4 3.75 8 3.75 14.25 8 14.25 8 12 12.25 8 12.25 1.75 8 1.75 8Z" />
          <circle cx="8" cy="8" r="1.75" />
        </Match>
        <Match when={props.tier === "write"}>
          <path d="m10.25 3.25 2.5 2.5L6 12.5H3.5V10Z" />
          <path d="m8.75 4.75 2.5 2.5" />
        </Match>
        <Match when={props.tier === "destructive"}>
          <path d="M8 2.5 14.25 13.25H1.75Z" />
          <path d="M8 6.75v2.5" />
          <path d="M8 11.25h.01" />
        </Match>
      </Switch>
    </svg>
  )
}

export type ApprovalRequestProps = {
  title: string
  description?: string
  detail?: string
  tier?: ApprovalTier
  allowAlways?: boolean
  decision?: ApprovalDecision
  onDecision?: (decision: ApprovalDecision, details: { always: boolean }) => void
}

export function ApprovalRequest(props: ApprovalRequestProps) {
  const [own, setOwn] = createSignal<ApprovalDecision | undefined>(undefined)
  const tier = () => props.tier ?? "write"
  const canAlways = () => !!props.allowAlways && tier() !== "destructive"
  const [always, setAlways] = createSignal<boolean>((previous) => canAlways() && !!previous)
  const decision = () => props.decision ?? own()
  const decide = (next: ApprovalDecision) => {
    setOwn(next)
    props.onDecision?.(next, { always: next === "approved" && canAlways() && always() })
  }
  return (
    <section
      data-slot="approval-request"
      data-tier={tier()}
      data-decision={decision() ?? "pending"}
      aria-label={props.title}
    >
      <div data-sd-approval-head="">
        <span data-sd-approval-icon="">
          <TierIcon tier={tier()} />
        </span>
        <div data-sd-approval-copy="">
          <strong>{props.title}</strong>
          <Show when={props.description}>
            <p>{props.description}</p>
          </Show>
        </div>
      </div>
      <Show when={props.detail}>
        <pre data-sd-approval-detail="">{props.detail}</pre>
      </Show>
      <div data-sd-approval-footer="">
        <Show
          when={decision()}
          fallback={
            <>
              <Show when={canAlways()}>
                <label data-sd-approval-always="">
                  <Checkbox checked={always()} onCheckedChange={(checked) => setAlways(checked === true)} />
                  Always allow
                </label>
              </Show>
              <div data-sd-approval-actions="">
                <Button variant="ghost" aria-label={`Deny: ${props.title}`} onClick={() => decide("denied")}>
                  Deny
                </Button>
                <Show
                  when={tier() === "destructive"}
                  fallback={
                    <Button
                      aria-label={`Approve: ${props.title}`}
                      data-agent-confirm={`Lets the agent ${props.title.charAt(0).toLowerCase()}${props.title.slice(1)}.`}
                      onClick={() => decide("approved")}
                    >
                      Approve
                    </Button>
                  }
                >
                  <HoldToConfirm
                    variant="danger"
                    label="Hold to approve"
                    confirmedLabel="Approved"
                    onConfirm={() => decide("approved")}
                  />
                </Show>
              </div>
            </>
          }
        >
          <div data-sd-approval-receipt="" role="status">
            <StatusGlyph status={decision() === "approved" ? "complete" : "skipped"} />
            <span>{decision() === "approved" ? "Approved" : "Denied"}</span>
            <Show when={decision() === "approved" && canAlways() && always()}>
              <small>Always allowed</small>
            </Show>
          </div>
        </Show>
      </div>
    </section>
  )
}

export type ApprovalBatchItem = { id: string; title: string; detail?: string }
export type ApprovalBatchProps = {
  title: string
  items: ApprovalBatchItem[]
  onApprove?: (ids: string[]) => void
  onDeny?: () => void
}

export function ApprovalBatch(props: ApprovalBatchProps) {
  const [selected, setSelected] = createSignal<string[]>((previous) => {
    const ids = new Set(props.items.map((item) => item.id))
    return previous ? previous.filter((id) => ids.has(id)) : [...ids]
  })
  const [result, setResult] = createSignal<{ decision: ApprovalDecision; count: number } | undefined>(undefined)
  const count = createMemo(() => selected().length)
  const toggle = (id: string, on: boolean) =>
    setSelected((ids) => (on ? [...new Set([...ids, id])] : ids.filter((item) => item !== id)))
  return (
    <section
      data-slot="approval-request"
      data-batch=""
      data-tier="write"
      data-decision={result()?.decision ?? "pending"}
      aria-label={props.title}
    >
      <div data-sd-approval-head="">
        <span data-sd-approval-icon="">
          <TierIcon tier="write" />
        </span>
        <div data-sd-approval-copy="">
          <strong>{props.title}</strong>
          <p>
            {props.items.length} {props.items.length === 1 ? "action" : "actions"}
          </p>
        </div>
      </div>
      <div data-sd-approval-items="" role="group" aria-label="Actions to approve">
        <For each={props.items}>
          {(item) => (
            <label data-sd-approval-item="">
              <Checkbox
                aria-label={item.title}
                checked={selected().includes(item.id)}
                disabled={!!result()}
                onCheckedChange={(checked) => toggle(item.id, checked === true)}
              />
              <span>
                <span>{item.title}</span>
                <Show when={item.detail}>
                  <small>{item.detail}</small>
                </Show>
              </span>
            </label>
          )}
        </For>
      </div>
      <div data-sd-approval-footer="">
        <Show
          when={result()}
          fallback={
            <div data-sd-approval-actions="">
              <Button
                variant="ghost"
                aria-label="Deny all"
                onClick={() => {
                  setResult({ decision: "denied", count: 0 })
                  props.onDeny?.()
                }}
              >
                Deny all
              </Button>
              <Button
                aria-label="Approve selected"
                data-agent-confirm={`Lets the agent ${props.title.charAt(0).toLowerCase()}${props.title.slice(1)}.`}
                disabled={count() === 0}
                onClick={() => {
                  setResult({ decision: "approved", count: count() })
                  props.onApprove?.(selected())
                }}
              >
                Approve{" "}
                <span data-sd-approval-count="" aria-hidden="true">
                  <AnimatedNumber value={count()} />
                </span>
              </Button>
            </div>
          }
        >
          <div data-sd-approval-receipt="" role="status">
            <StatusGlyph status={result()?.decision === "approved" ? "complete" : "skipped"} />
            <span>
              {result()?.decision === "approved" ? `Approved ${result()?.count} of ${props.items.length}` : "Denied"}
            </span>
          </div>
        </Show>
      </div>
    </section>
  )
}
