import { createSignal } from "solid-js"
import { CustomerDirectory, type Customer } from "@/components/ui/customer-directory"

const initialCustomers: Customer[] = [
  {
    id: "c1",
    name: "Atlas Works",
    contact: "Jordan Ellis",
    email: "jordan@atlas.example",
    status: "active",
    annualValue: 32000,
    since: "Mar 2024",
    owner: "Sam Lee",
    followUp: true,
    activity: [
      { id: "e1", title: "Quarterly review", detail: "Discussed next quarter’s rollout", date: "Dec 4" },
      { id: "e2", title: "Invoice paid", detail: "$8,000 · Q4", date: "Nov 30" },
      { id: "e3", title: "Support request closed", detail: "Permissions walkthrough", date: "Nov 18" },
    ],
  },
  {
    id: "c2",
    name: "Form & Field",
    contact: "Amara Wells",
    email: "amara@field.example",
    status: "trial",
    annualValue: 12400,
    since: "Nov 2026",
    owner: "Sam Lee",
    followUp: false,
    activity: [{ id: "e1", title: "Trial started", detail: "12 invited teammates", date: "Nov 24" }],
  },
  {
    id: "c3",
    name: "Northline",
    contact: "Drew Patel",
    email: "drew@northline.example",
    status: "at-risk",
    annualValue: 18600,
    since: "Feb 2025",
    owner: "Mina Park",
    followUp: true,
    activity: [{ id: "e1", title: "Renewal due", detail: "Waiting for updated terms", date: "Dec 1" }],
  },
  {
    id: "c4",
    name: "Stillwater",
    contact: "Riley Morgan",
    email: "riley@stillwater.example",
    status: "active",
    annualValue: 24600,
    since: "Jun 2023",
    owner: "Mina Park",
    followUp: false,
    activity: [{ id: "e1", title: "Contract renewed", detail: "Annual plan confirmed", date: "Dec 2" }],
  },
  {
    id: "c5",
    name: "Common Ground",
    contact: "Avery Kim",
    email: "avery@ground.example",
    status: "active",
    annualValue: 8400,
    since: "Sep 2025",
    owner: "Alex Chen",
    followUp: false,
    activity: [{ id: "e1", title: "Seats added", detail: "4 new users", date: "Nov 28" }],
  },
]
export function Example() {
  const [customers, setCustomers] = createSignal(initialCustomers)
  return (
    <CustomerDirectory
      customers={customers()}
      onFollowUpChange={(id, followUp) =>
        setCustomers((items) => items.map((customer) => (customer.id === id ? { ...customer, followUp } : customer)))
      }
    />
  )
}
