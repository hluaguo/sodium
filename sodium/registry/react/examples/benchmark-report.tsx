import { BenchmarkReport, type BenchmarkMetric, type BenchmarkRelease } from "@/components/ui/benchmark-report"

const metrics: BenchmarkMetric[] = [
  { id: "build", label: "Build time", unit: "s", fractionDigits: 1, better: "lower" },
  { id: "cold", label: "Cold start", unit: "ms", better: "lower" },
  { id: "memory", label: "Peak memory", unit: "MB", better: "lower" },
  { id: "rate", label: "Throughput", unit: "files/s", better: "higher" },
]

function sample(center: number, spread: number, tail = 0) {
  return Array.from({ length: 401 }, (_, i) => {
    const p = (i + 0.5) / 401
    return center + spread * Math.log(p / (1 - p)) + tail * Math.max(0, 2 * p - 1) ** 3
  })
}

const baseline: BenchmarkRelease = {
  id: "1.0",
  label: "v1.0",
  samples: { build: sample(42.8, 2), cold: sample(186, 18, 33), memory: sample(240, 16), rate: sample(815, 29) },
}

const releases: BenchmarkRelease[] = [
  {
    id: "1.2",
    label: "v1.2",
    samples: {
      build: sample(28.4, 1.4, 3),
      cold: sample(112, 12, 46),
      memory: sample(254, 7, 10),
      rate: sample(1210, 42),
    },
    findings: [
      "Reusing the module graph cut median build time by a third.",
      "The cache raised median memory use, but peak memory at P95 fell.",
    ],
  },
  {
    id: "1.1",
    label: "v1.1",
    samples: {
      build: sample(36.2, 1.9, 4),
      cold: sample(148, 14, 25),
      memory: sample(222, 14, 22),
      rate: sample(963, 38),
    },
    findings: [
      "Parallel parsing improved throughput and reduced cold starts.",
      "Peak memory stayed below the v1.0 baseline at all three percentiles.",
    ],
  },
]

export function Example(props: { headingLevel?: 1 | 2 | 3 } = {}) {
  return (
    <BenchmarkReport
      headingLevel={props.headingLevel}
      title="Build benchmarks"
      metrics={metrics}
      baseline={baseline}
      releases={releases}
    />
  )
}
