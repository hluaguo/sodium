import { createSignal } from "solid-js"
import { drawTraceField } from "@/lib/sodium-trace-field"
import { SaasLanding } from "@/components/ui/saas-landing"
import type { MetricSeries } from "@/components/ui/metric-explorer"
import type { SubscriptionPlan } from "@/components/ui/subscription-plans"

const series = (values: number[]) =>
  values.map((value, i) => ({
    timestamp: `2026-09-${String(i + 1).padStart(2, "0")}`,
    label: `Sep ${i + 1}`,
    value,
    baseline: Math.round((values[i - 1] ?? value) * (0.94 + 0.1 * Math.sin(i))),
  }))

const metrics = [
  {
    id: "latency",
    label: "P95 latency",
    format: "duration",
    higherIsBetter: false,
    points: series([
      171, 160, 168, 159, 147, 157, 154, 162, 176, 194, 188, 236, 201, 187, 213, 179, 168, 159, 152, 163, 154, 145, 138,
      150, 144, 147, 138, 134, 141, 128,
    ]),
  },
  {
    id: "requests",
    label: "Requests",
    format: "compact",
    fractionDigits: 1,
    points: series([
      19540, 20400, 18600, 18900, 21600, 25000, 23600, 27800, 24900, 24100, 24650, 28200, 30300, 28000, 30100, 29500,
      33700, 32600, 32400, 33900, 36900, 34800, 33100, 34900, 39000, 37100, 40800, 39600, 42500, 43800,
    ]),
  },
  {
    id: "errors",
    label: "Errors",
    higherIsBetter: false,
    points: series([
      54, 57, 48, 51, 43, 44, 45, 42, 41, 52, 58, 96, 70, 51, 62, 45, 33, 35, 29, 32, 27, 24, 28, 23, 28, 26, 19, 21,
      15, 18,
    ]),
  },
] satisfies MetricSeries[]

const routes = ["POST /payments", "GET /products", "GET /cart", "POST /orders"].map((label, index) => {
  const share = [0.4, 0.3, 0.2, 0.1][index]
  const samples = metrics.map((metric) => ({
    ...metric,
    points: metric.points.map((point, day) => {
      const factor =
        metric.id === "latency"
          ? 1.4 - 0.25 * index
          : share + (index % 2 ? 1 : -1) * 0.05 * Math.sin(day + Math.floor(index / 2))
      return { ...point, value: Math.round(point.value * factor), baseline: Math.round(point.baseline * factor) }
    }),
  }))
  const history = samples[1].points.map((point) => point.value)
  return { id: label, label, value: history.at(-1)!, previous: history.at(-2), history, metrics: samples }
})

const plans: SubscriptionPlan[] = [
  { id: "solo", name: "Solo", price: { monthly: 0, annual: 0 }, features: { services: "1", history: "24 hours" } },
  {
    id: "team",
    name: "Team",
    price: { monthly: 24, annual: 240 },
    features: { services: "10", history: "30 days", alerts: true },
  },
  {
    id: "scale",
    name: "Scale",
    price: { monthly: 96, annual: 960 },
    features: { services: "Unlimited", history: "1 year", alerts: true },
  },
]

export function Example(props: { headingLevel?: 1 | 2 | 3 } = {}) {
  const [message, setMessage] = createSignal("")
  return (
    <SaasLanding
      headingLevel={props.headingLevel}
      brand="Traceform"
      logo={
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M1 5 17 1v4L1 9zm3 7 16-4v4L4 16zm3 7 16-4v4L7 23z" />
        </svg>
      }
      headline={"Every request,\nin focus."}
      description="Trace slow requests, compare releases and catch errors across your API."
      animated
      artwork={
        <div data-sd-trace-field="">
          <canvas data-plane="0" width={1200} height={1200} ref={drawTraceField} />
          <canvas data-plane="1" width={1440} height={1440} ref={drawTraceField} />
          <canvas data-plane="2" width={1200} height={1200} ref={drawTraceField} />
        </div>
      }
      demoTitle="Checkout API"
      routes={routes}
      metrics={metrics}
      pricing={{
        label: "Pricing",
        plans,
        features: [
          { id: "services", label: "Services" },
          { id: "history", label: "Retention" },
          { id: "alerts", label: "Alerts" },
        ],
        get message() {
          return message()
        },
        onValueChange: () => setMessage(""),
        onConfirm: (quote) =>
          setMessage(`${quote.planName} selected for ${quote.cycle} billing. No charge in this demo.`),
      }}
    />
  )
}
