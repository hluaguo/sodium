"use client"
import { useState, type CSSProperties } from "react"
import { AnimatedNumber } from "./animated-number"
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./collapsible"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import {
  dayLevels,
  formatMinutes,
  historyDays,
  incidentsFor,
  isOngoing,
  overallLabels,
  overallState,
  serviceState,
  stageLabels,
  stateLabels,
  uptime,
  uptimeRanges,
  type IncidentImpact,
  type IncidentStage,
  type IncidentUpdate,
  type ServiceState,
  type StatusIncident,
  type StatusService,
  type UptimeRange,
} from "@/lib/sodium-status-page"
import "./status-page.css"

export type { IncidentImpact, IncidentStage, IncidentUpdate, ServiceState, StatusIncident, StatusService, UptimeRange }
export type StatusPageProps = {
  services?: StatusService[]
  incidents?: StatusIncident[]
  /** The range shown first. Defaults to `"30"`. */
  defaultRange?: UptimeRange
  onRangeChange?: (range: UptimeRange) => void
}

export function StatusPage({
  services = [],
  incidents = [],
  defaultRange = "30",
  onRangeChange,
}: StatusPageProps = {}) {
  const [range, setRange] = useState<UptimeRange>(defaultRange)
  const overall = overallState(services, incidents)
  const nameOf = (id: string) => services.find((service) => service.id === id)?.name ?? id

  return (
    <section
      data-slot="status-page"
      aria-label="System status"
      style={{ "--sp-zoom": String(historyDays / Number(range)) } as CSSProperties}
    >
      <header data-sp-head="">
        <h2>System status</h2>
        {services.length > 0 && (
          <SegmentedControl
            size="sm"
            aria-label="Uptime range"
            value={range}
            onValueChange={(value) => {
              if (value !== "30" && value !== "90") return
              setRange(value)
              onRangeChange?.(value)
            }}
          >
            {uptimeRanges.map((option) => (
              <SegmentedControlItem key={option.value} value={option.value}>
                {option.label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        )}
      </header>
      {overall ? (
        <>
          <div data-sp-overall="" data-sp-tone={overall}>
            <p data-sp-summary="">
              <span data-sp-dot="" aria-hidden="true" />
              {overallLabels[overall]}
            </p>
            {incidents.filter(isOngoing).map((incident) => {
              const latest = incident.updates[0]
              return (
                <div key={incident.id} data-sp-current="">
                  <h3>
                    {incident.title} <span>· {nameOf(incident.service)}</span>
                  </h3>
                  {latest && (
                    <ol data-sp-updates="">
                      <li>
                        <time>{latest.time}</time>
                        <p>
                          <strong>{stageLabels[latest.stage]}</strong> {latest.text}
                        </p>
                      </li>
                    </ol>
                  )}
                </div>
              )
            })}
          </div>
          <div data-sp-services="" role="list" aria-label="Services">
            {services.map((service) => {
              const state = serviceState(service, incidents)
              const history = incidentsFor(service, incidents, range)
              return (
                <div key={service.id} data-sp-service="" role="listitem">
                  <Collapsible>
                    <CollapsibleTrigger data-sp-trigger="">
                      <span data-sp-name="">{service.name}</span>
                      <span data-sp-state="" data-sp-tone={state}>
                        <span data-sp-dot="" aria-hidden="true" />
                        {stateLabels[state]}
                      </span>
                    </CollapsibleTrigger>
                    <div data-sp-strip="" aria-hidden="true">
                      <div data-sp-bars="">
                        {dayLevels(service, incidents).map((level, index) => (
                          <span key={index} data-level={level} />
                        ))}
                      </div>
                    </div>
                    <div data-sp-axis="">
                      <span aria-hidden="true">{range} days ago</span>
                      <span data-sp-uptime="">
                        <AnimatedNumber
                          value={uptime(service, incidents, range)}
                          fractionDigits={2}
                          suffix="%"
                          label={`${service.name} uptime`}
                        />{" "}
                        uptime
                      </span>
                      <span aria-hidden="true">Today</span>
                    </div>
                    <CollapsiblePanel>
                      {history.length ? (
                        <ol data-sp-history="">
                          {history.map((incident) => (
                            <li key={incident.id} data-sp-incident="">
                              <p data-sp-incident-head="" data-sp-tone={incident.impact}>
                                <span data-sp-dot="" aria-hidden="true" />
                                <strong>{incident.title}</strong>
                                <span>
                                  {incident.date} · {formatMinutes(incident.minutes)} · {stateLabels[incident.impact]}
                                </span>
                              </p>
                              <ol data-sp-updates="">
                                {incident.updates.map((update) => (
                                  <li key={`${update.stage}-${update.time}`}>
                                    <time>{update.time}</time>
                                    <p>
                                      <strong>{stageLabels[update.stage]}</strong> {update.text}
                                    </p>
                                  </li>
                                ))}
                              </ol>
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <p data-sp-empty="">No incidents in the last {range} days.</p>
                      )}
                    </CollapsiblePanel>
                  </Collapsible>
                </div>
              )
            })}
          </div>
        </>
      ) : (
        <p data-sp-empty="">No services configured.</p>
      )}
    </section>
  )
}
