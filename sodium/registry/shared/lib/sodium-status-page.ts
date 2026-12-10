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

export function overallState(
  services: readonly StatusService[],
  incidents: readonly StatusIncident[],
): ServiceState | undefined {
  if (!services.length) return undefined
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
