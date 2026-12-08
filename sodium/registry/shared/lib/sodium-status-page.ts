export type ServiceState = "operational" | "degraded" | "outage"
export type IncidentImpact = Exclude<ServiceState, "operational">
export type IncidentStage = "investigating" | "identified" | "monitoring" | "resolved"
export type UptimeRange = "30" | "90"
export type DayLevel = "up" | IncidentImpact

export type StatusService = { id: string; name: string }
export type IncidentUpdate = { stage: IncidentStage; time: string; text: string }
export type StatusIncident = {
  id: string
  /** The `id` of the affected service. */
  service: string
  title: string
  impact: IncidentImpact
  /** Whole days before today; today is 0. */
  daysAgo: number
  /** Display date, such as "Nov 26". */
  date: string
  /** Minutes of impact so far. Outage minutes count against uptime; degraded minutes don't. */
  minutes: number
  /** Newest first. The incident is ongoing until its newest update is resolved. */
  updates: IncidentUpdate[]
}

/** The longest range, and the number of days each uptime strip draws. */
export const historyDays = 90

export const uptimeRanges: { value: UptimeRange; label: string }[] = [
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
]

export const stateLabels: Record<ServiceState, string> = {
  operational: "Operational",
  degraded: "Degraded",
  outage: "Outage",
}
export const overallLabels: Record<ServiceState, string> = {
  operational: "All systems operational",
  degraded: "Degraded performance",
  outage: "Service outage",
}
export const stageLabels: Record<IncidentStage, string> = {
  investigating: "Investigating",
  identified: "Identified",
  monitoring: "Monitoring",
  resolved: "Resolved",
}

export const isOngoing = (incident: StatusIncident) => incident.updates[0]?.stage !== "resolved"

const worse = (a: ServiceState, b: ServiceState): ServiceState =>
  a === "outage" || b === "outage" ? "outage" : a === "degraded" || b === "degraded" ? "degraded" : "operational"

export function serviceState(service: StatusService, incidents: readonly StatusIncident[]): ServiceState {
  return incidents
    .filter((incident) => incident.service === service.id && isOngoing(incident))
    .reduce<ServiceState>((state, incident) => worse(state, incident.impact), "operational")
}

export function overallState(services: readonly StatusService[], incidents: readonly StatusIncident[]): ServiceState {
  return services.reduce<ServiceState>(
    (state, service) => worse(state, serviceState(service, incidents)),
    "operational",
  )
}

/** One level per day, oldest first, ending today. The worst incident of a day sets its level. */
export function dayLevels(
  service: StatusService,
  incidents: readonly StatusIncident[],
  days = historyDays,
): DayLevel[] {
  const levels = Array.from<DayLevel>({ length: days }).fill("up")
  for (const incident of incidents) {
    if (incident.service !== service.id || incident.daysAgo < 0 || incident.daysAgo >= days) continue
    const index = days - 1 - incident.daysAgo
    levels[index] = levels[index] === "outage" ? "outage" : incident.impact
  }
  return levels
}

/** Uptime over the range as a percentage, rounded down to two decimals so any outage shows. */
export function uptime(service: StatusService, incidents: readonly StatusIncident[], range: UptimeRange) {
  const days = Number(range)
  const down = incidents
    .filter((incident) => incident.service === service.id && incident.impact === "outage" && incident.daysAgo < days)
    .reduce((minutes, incident) => minutes + incident.minutes, 0)
  return Math.floor((1 - down / (days * 24 * 60)) * 10000) / 100
}

/** A service's incidents within the range, newest first. */
export function incidentsFor(service: StatusService, incidents: readonly StatusIncident[], range: UptimeRange) {
  return incidents
    .filter((incident) => incident.service === service.id && incident.daysAgo < Number(range))
    .sort((a, b) => a.daysAgo - b.daysAgo)
}

export function formatMinutes(minutes: number) {
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}

export const statusServices: StatusService[] = [
  { id: "api", name: "API" },
  { id: "dashboard", name: "Dashboard" },
  { id: "webhooks", name: "Webhooks" },
  { id: "storage", name: "Storage" },
]

export const statusIncidents: StatusIncident[] = [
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
