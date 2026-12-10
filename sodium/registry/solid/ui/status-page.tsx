import { createSignal, For, Show } from "solid-js"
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

export function StatusPage(props: StatusPageProps = {}) {
  const [chosen, setChosen] = createSignal<UptimeRange>()
  const range = () => chosen() ?? props.defaultRange ?? "30"
  const services = () => props.services ?? []
  const incidents = () => props.incidents ?? []
  const overall = () => overallState(services(), incidents())
  const nameOf = (id: string) => services().find((service) => service.id === id)?.name ?? id

  return (
    <section
      data-slot="status-page"
      aria-label="System status"
      style={{ "--sp-zoom": String(historyDays / Number(range())) }}
    >
      <header data-sp-head="">
        <h2>System status</h2>
        <Show when={services().length}>
          <SegmentedControl
            size="sm"
            aria-label="Uptime range"
            value={range()}
            onValueChange={(value) => {
              if (value !== "30" && value !== "90") return
              setChosen(value)
              props.onRangeChange?.(value)
            }}
          >
            <For each={uptimeRanges}>
              {(option) => <SegmentedControlItem value={option.value}>{option.label}</SegmentedControlItem>}
            </For>
          </SegmentedControl>
        </Show>
      </header>
      <Show when={overall()} fallback={<p data-sp-empty="">No services configured.</p>}>
        {(state) => (
          <>
            <div data-sp-overall="" data-sp-tone={state()}>
              <p data-sp-summary="">
                <span data-sp-dot="" aria-hidden="true" />
                {overallLabels[state()]}
              </p>
              <For each={incidents().filter(isOngoing)}>
                {(incident) => (
                  <div data-sp-current="">
                    <h3>
                      {incident.title} <span>· {nameOf(incident.service)}</span>
                    </h3>
                    <Show when={incident.updates[0]}>
                      {(latest) => (
                        <ol data-sp-updates="">
                          <li>
                            <time>{latest().time}</time>
                            <p>
                              <strong>{stageLabels[latest().stage]}</strong> {latest().text}
                            </p>
                          </li>
                        </ol>
                      )}
                    </Show>
                  </div>
                )}
              </For>
            </div>
            <div data-sp-services="" role="list" aria-label="Services">
              <For each={services()}>
                {(service) => {
                  const state = () => serviceState(service, incidents())
                  const history = () => incidentsFor(service, incidents(), range())
                  return (
                    <div data-sp-service="" role="listitem">
                      <Collapsible>
                        <CollapsibleTrigger data-sp-trigger="">
                          <span data-sp-name="">{service.name}</span>
                          <span data-sp-state="" data-sp-tone={state()}>
                            <span data-sp-dot="" aria-hidden="true" />
                            {stateLabels[state()]}
                          </span>
                        </CollapsibleTrigger>
                        <div data-sp-strip="" aria-hidden="true">
                          <div data-sp-bars="">
                            <For each={dayLevels(service, incidents())} keyed={false}>
                              {(level) => <span data-level={level()} />}
                            </For>
                          </div>
                        </div>
                        <div data-sp-axis="">
                          <span aria-hidden="true">{range()} days ago</span>
                          <span data-sp-uptime="">
                            <AnimatedNumber
                              value={uptime(service, incidents(), range())}
                              fractionDigits={2}
                              suffix="%"
                              label={`${service.name} uptime`}
                            />{" "}
                            uptime
                          </span>
                          <span aria-hidden="true">Today</span>
                        </div>
                        <CollapsiblePanel>
                          <Show
                            when={history().length}
                            fallback={<p data-sp-empty="">No incidents in the last {range()} days.</p>}
                          >
                            <ol data-sp-history="">
                              <For each={history()}>
                                {(incident) => (
                                  <li data-sp-incident="">
                                    <p data-sp-incident-head="" data-sp-tone={incident.impact}>
                                      <span data-sp-dot="" aria-hidden="true" />
                                      <strong>{incident.title}</strong>
                                      <span>
                                        {incident.date} · {formatMinutes(incident.minutes)} ·{" "}
                                        {stateLabels[incident.impact]}
                                      </span>
                                    </p>
                                    <ol data-sp-updates="">
                                      <For each={incident.updates}>
                                        {(update) => (
                                          <li>
                                            <time>{update.time}</time>
                                            <p>
                                              <strong>{stageLabels[update.stage]}</strong> {update.text}
                                            </p>
                                          </li>
                                        )}
                                      </For>
                                    </ol>
                                  </li>
                                )}
                              </For>
                            </ol>
                          </Show>
                        </CollapsiblePanel>
                      </Collapsible>
                    </div>
                  )
                }}
              </For>
            </div>
          </>
        )}
      </Show>
    </section>
  )
}
