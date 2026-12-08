import { InboxTriage, type InboxItem } from "@/components/ui/inbox-triage"

const now = "2026-12-07T16:00:00"

const items: InboxItem[] = [
  {
    id: "msg-1",
    from: "Priya Natarajan",
    priority: "urgent",
    receivedAt: "2026-12-07T15:42:00",
    subject: "Refund for duplicate charge on order 48213",
    snippet: "The customer was billed twice for the annual plan and is asking for one charge back today.",
    body: [
      "The customer was billed twice for the annual plan on 4 December. Both charges settled, and the second one has no matching invoice.",
      "They're asking for one charge back today so their finance team can close the month. The account is otherwise in good standing.",
    ],
    tags: ["billing", "enterprise"],
    actions: [
      { id: "refund", label: "Refund $1,188", completes: true },
      { id: "escalate", label: "Escalate" },
    ],
  },
  {
    id: "msg-2",
    from: "Jonas Weber",
    priority: "urgent",
    receivedAt: "2026-12-07T13:05:00",
    subject: "Webhook deliveries failing for the EU region",
    snippet: "About 12% of deliveries since noon return timeouts. Retries are queued but growing.",
    body: [
      "About 12% of webhook deliveries in the EU region have timed out since noon. Retries are queued, and the queue is growing by roughly 400 an hour.",
      "No customer reports yet. The receiving endpoints look healthy, so the problem is probably on our side of the network.",
    ],
    tags: ["incident", "eu-west"],
    actions: [{ id: "page", label: "Page on-call", completes: true }],
  },
  {
    id: "msg-3",
    from: "Lena Okafor",
    priority: "high",
    receivedAt: "2026-12-07T10:18:00",
    subject: "Contract redlines for the renewal",
    snippet: "Legal marked up sections 4 and 9. They need a yes or no on the liability cap by Wednesday.",
    body: "Legal marked up sections 4 and 9 of the renewal. The open question is the liability cap: they propose twelve months of fees instead of six.\n\nThey need a yes or no by Wednesday to keep the signing date.",
    tags: ["legal"],
    actions: [
      { id: "approve", label: "Approve terms", completes: true },
      { id: "decline", label: "Decline", tone: "danger", completes: true },
    ],
  },
  {
    id: "msg-4",
    from: "Marco Bianchi",
    priority: "high",
    receivedAt: "2026-12-06T17:40:00",
    subject: "Access request: production read replica",
    snippet: "Requesting read-only access for the quarterly churn analysis, expires in 14 days.",
    body: "Requesting read-only access to the production read replica for the quarterly churn analysis. Access would expire automatically after 14 days.",
    tags: ["access"],
    actions: [{ id: "grant", label: "Grant access", completes: true }],
  },
  {
    id: "msg-5",
    from: "Hana Sato",
    priority: "normal",
    receivedAt: "2026-12-05T09:12:00",
    subject: "Design review notes for onboarding",
    snippet: "Three changes from Friday's review, plus one open question on the empty state.",
    body: "Three changes came out of Friday's review: shorter first step, a skip link on step two, and clearer progress. One open question remains on the empty state.",
    tags: ["design"],
  },
  {
    id: "msg-6",
    from: "Tomás Rivera",
    priority: "normal",
    receivedAt: "2026-12-04T14:30:00",
    subject: "Invoice 2291 is ready for approval",
    snippet: "Hosting for November came in 3% under forecast.",
    body: "Hosting for November came in 3% under forecast. The invoice is attached and ready for approval.",
    tags: ["billing"],
    actions: [{ id: "approve-invoice", label: "Approve invoice", completes: true }],
  },
  {
    id: "msg-7",
    from: "Aisha Rahman",
    priority: "low",
    receivedAt: "2026-12-01T11:00:00",
    subject: "Team offsite dates",
    snippet: "Two options in late January. Vote by the end of the week.",
    body: "Two options in late January: the 21st to 23rd, or the 28th to 30th. Vote by the end of the week.",
  },
  {
    id: "msg-8",
    from: "Noah Fischer",
    priority: "normal",
    receivedAt: "2026-12-03T08:45:00",
    done: true,
    subject: "SSO certificate rotated",
    snippet: "The new certificate is live and the old one is revoked.",
    body: "The new certificate is live and the old one is revoked. No sign-in errors since the switch.",
    tags: ["security"],
  },
]

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function Example() {
  return (
    <div style={{ width: "min(100%, 56rem)", "min-width": 0 }}>
      <InboxTriage label="Inbox" items={items} now={now} onAction={() => wait(600)} />
    </div>
  )
}
