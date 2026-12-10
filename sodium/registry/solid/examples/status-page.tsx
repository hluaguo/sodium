import { StatusPage, type StatusIncident, type StatusService } from "@/components/ui/status-page"

const statusServices: StatusService[] = [
  { id: "api", name: "API" },
  { id: "dashboard", name: "Dashboard" },
  { id: "webhooks", name: "Webhooks" },
  { id: "storage", name: "Storage" },
]

const statusIncidents: StatusIncident[] = [
  {
    id: "webhooks-delayed",
    service: "webhooks",
    title: "Webhook deliveries delayed",
    impact: "degraded",
    daysAgo: 0,
    date: "Today",
    minutes: 48,
    updates: [
      { stage: "monitoring", time: "10:42", text: "A fix is out. Deliveries are catching up as the queue drains." },
      {
        stage: "identified",
        time: "10:15",
        text: "A stuck worker pool was holding back retries. We're restarting it.",
      },
      { stage: "investigating", time: "09:54", text: "Some deliveries are arriving late. We're looking into it." },
    ],
  },
  {
    id: "api-errors",
    service: "api",
    title: "Elevated error rates",
    impact: "outage",
    daysAgo: 12,
    date: "Nov 26",
    minutes: 23,
    updates: [
      {
        stage: "resolved",
        time: "15:31",
        text: "Error rates are back to normal. We rolled back a config change and added a check for it.",
      },
      { stage: "identified", time: "15:14", text: "A config change caused the errors. We're rolling it back." },
      { stage: "investigating", time: "15:08", text: "Some requests are failing with 502 responses." },
    ],
  },
  {
    id: "storage-slow",
    service: "storage",
    title: "Slow uploads in eu-west",
    impact: "degraded",
    daysAgo: 41,
    date: "Oct 28",
    minutes: 95,
    updates: [
      { stage: "resolved", time: "13:05", text: "Upload times are normal again after we added capacity." },
      { stage: "investigating", time: "11:30", text: "Uploads to eu-west are slower than usual." },
    ],
  },
  {
    id: "webhooks-failing",
    service: "webhooks",
    title: "Deliveries failing",
    impact: "outage",
    daysAgo: 52,
    date: "Oct 17",
    minutes: 37,
    updates: [
      { stage: "resolved", time: "08:47", text: "Deliveries resumed and we replayed every missed event." },
      { stage: "investigating", time: "08:10", text: "No deliveries are going out. We're investigating." },
    ],
  },
  {
    id: "api-down",
    service: "api",
    title: "Requests timing out",
    impact: "outage",
    daysAgo: 63,
    date: "Oct 6",
    minutes: 132,
    updates: [
      {
        stage: "resolved",
        time: "21:52",
        text: "All regions are serving requests again. A database failover took longer than planned.",
      },
      { stage: "identified", time: "20:31", text: "The primary database is failing over to a replica." },
      { stage: "investigating", time: "19:40", text: "Requests are timing out in every region." },
    ],
  },
  {
    id: "dashboard-sign-in",
    service: "dashboard",
    title: "Sign-in failures",
    impact: "outage",
    daysAgo: 77,
    date: "Sep 22",
    minutes: 18,
    updates: [
      { stage: "resolved", time: "07:26", text: "Sign-in works again. An expired certificate was replaced." },
      { stage: "investigating", time: "07:08", text: "People can't sign in to the dashboard." },
    ],
  },
]

export function Example() {
  return <StatusPage services={statusServices} incidents={statusIncidents} />
}
