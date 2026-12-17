import { Dynamic, type JSX } from "@solidjs/web"
import { createSignal, For, onSettled, Show } from "solid-js"
import { formatMetricValue } from "@/lib/sodium-metric-explorer"
import { observeMotion } from "@/lib/sodium-ambient-motion"
import { scrollToSection } from "@/lib/sodium-scroll-spy"
import { Button } from "./button"
import { MetricExplorer, type MetricSeries } from "./metric-explorer"
import { Navbar } from "./navbar"
import { RankedBreakdown, type BreakdownItem } from "./ranked-breakdown"
import { Sparkline } from "./sparkline"
import { SubscriptionPlans, type SubscriptionPlansProps } from "./subscription-plans"
import "./landing-page.css"
import "./saas-landing.css"

export type SaasLandingProps = {
  brand: string
  logo?: JSX.Element
  headline: string
  description: string
  animated?: boolean
  artwork: JSX.Element
  metrics: MetricSeries[]
  routes?: (BreakdownItem & { metrics: MetricSeries[] })[]
  demoTitle: string
  pricing: SubscriptionPlansProps
  headingLevel?: 1 | 2 | 3
  idPrefix?: string
}

export function SaasLanding(props: SaasLandingProps) {
  const [paused, setPaused] = createSignal(false)
  let art!: HTMLDivElement
  onSettled(() => observeMotion(art))
  const id = (section: string) => `${props.idPrefix ?? "saas"}-${section}`
  const [metric, setMetric] = createSignal<string>()
  const [route, setRoute] = createSignal<string | null>(null)
  const selected = () => props.routes?.find((item) => item.id === route())
  function navigate(target: string) {
    const item = props.metrics.find((entry) => id(`metric-${entry.id}`) === target)
    if (item) explore(item.id)
    else scrollToSection(target)
  }
  function explore(value?: string) {
    setRoute(null)
    if (value) setMetric(value)
    scrollToSection(id("demo"))
  }
  return (
    <div data-slot="saas-landing" data-sd-landing="">
      <Navbar
        motion="expand"
        name={props.brand}
        logo={props.logo}
        href={`#${id("overview")}`}
        items={[
          { id: id("overview"), label: "Overview", href: `#${id("overview")}` },
          {
            id: id("metrics"),
            label: "Live demo",
            links: props.metrics.map((entry) => ({
              id: id(`metric-${entry.id}`),
              label: entry.label,
              href: `#${id("demo")}`,
            })),
          },
          { id: id("pricing"), label: "Pricing", href: `#${id("pricing")}` },
        ]}
        onNavigate={navigate}
      />
      <section id={id("overview")} data-slot="saas-landing-hero" aria-labelledby={id("title")}>
        <div data-sd-landing-inner="">
          <div
            data-sd-saas-art=""
            ref={art}
            data-sd-landing-art=""
            data-offscreen=""
            data-paused={paused() ? "" : undefined}
            aria-hidden="true"
          >
            {props.artwork}
          </div>
          <div data-sd-saas-intro="">
            <Dynamic
              component={`h${props.headingLevel ?? 1}` as const}
              id={id("title")}
              data-slot="saas-landing-title"
              data-sd-landing-title=""
            >
              <For each={props.headline.split("\n")}>
                {(line) => (
                  <span data-sd-landing-line="">
                    <span>{line}</span>
                  </span>
                )}
              </For>
            </Dynamic>
            <p data-sd-landing-copy="">{props.description}</p>
            <Button size="lg" onClick={() => explore()}>
              Explore the demo
              <svg
                data-sd-button-arrow=""
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path data-sd-arrow-stem="" d="M3.5 8h8" />
                <path data-sd-arrow-head="" d="M8 4.5 11.5 8 8 11.5" />
              </svg>
            </Button>
          </div>
          <Show when={props.animated}>
            <Button
              data-sd-landing-playback=""
              size="icon"
              variant="ghost"
              aria-label={paused() ? "Play animation" : "Pause animation"}
              onClick={() => setPaused((value) => !value)}
            >
              <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d={paused() ? "M4 2.5 13 8 4 13.5Z" : "M4 3h2.5v10H4zM9.5 3H12v10H9.5z"} />
              </svg>
            </Button>
          </Show>
          <div data-sd-saas-samples="">
            <For each={props.metrics.filter((item) => item.points.length)}>
              {(item) => (
                <Button
                  variant="ghost"
                  aria-label={`Explore ${item.label}`}
                  aria-describedby={id(`sample-${item.id}`)}
                  onClick={() => explore(item.id)}
                >
                  <span>
                    {item.label}
                    <strong id={id(`sample-${item.id}`)}>{formatMetricValue(item.points.at(-1)!.value, item)}</strong>
                  </span>
                  <Sparkline values={item.points.map((point) => point.value)} showEnd />
                </Button>
              )}
            </For>
          </div>
        </div>
      </section>
      <section id={id("demo")} data-sd-landing-inner="" data-sd-saas-demo="" aria-label="Live demo">
        <MetricExplorer
          title={selected()?.label ?? props.demoTitle}
          metrics={selected()?.metrics ?? props.metrics}
          metricId={metric()}
          onMetricChange={setMetric}
        />
        <Show when={!!props.routes?.length}>
          <RankedBreakdown
            title="Requests by route"
            items={props.routes!}
            value={selected()?.id ?? null}
            onValueChange={setRoute}
          />
        </Show>
      </section>
      <section id={id("pricing")} data-sd-landing-inner="">
        <SubscriptionPlans {...props.pricing} />
      </section>
      <footer data-sd-landing-footer="" data-sd-landing-inner="">
        {props.brand}
        <Button variant="ghost" onClick={() => scrollToSection(id("overview"))}>
          Back to top ↑
        </Button>
      </footer>
    </div>
  )
}
