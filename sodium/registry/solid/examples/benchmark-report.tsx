import { BenchmarkReport, type BenchmarkMetric, type BenchmarkRelease } from "@/components/ui/benchmark-report"

const metrics: BenchmarkMetric[] = [
  { id: "build", label: "Build time", unit: "s", fractionDigits: 1, better: "lower" },
  { id: "cold", label: "Cold start", unit: "ms", better: "lower" },
  { id: "memory", label: "Peak memory", unit: "MB", better: "lower" },
  { id: "rate", label: "Throughput", unit: "files/s", better: "higher" },
]

const environment = {
  hardware: "Apple M4 Pro · 48 GB",
  os: "macOS 15.6 · arm64",
  runtime: "Node.js 24.11.1",
  warmup: "10 runs discarded",
  harness: "Hyperfine · isolated builds",
}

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
      "Reusing the module graph cut median build time by 14.4 s, from 42.8 s to 28.4 s.",
      "Cold starts took 112 ms at the median and stayed below 210 ms for 99% of runs.",
      "The graph cache cost 14 MB at the median. At P95, peak memory fell from 287 MB to 282 MB.",
      "Workers processed 1,210 files/s at the median, 395 more than the baseline.",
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
      "Parallel parsing trimmed 6.6 s from the median build. At P99, it finished 6.4% faster than v1.0.",
      "Deferring plugin discovery brought median startup down from 186 ms to 148 ms.",
      "Peak memory fell by 18 MB at the median and stayed below 280 MB at P95.",
      "The parser sustained 963 files/s at the median and crossed 1,000 files/s at P90.",
    ],
  },
  {
    id: "1.3-rc",
    label: "v1.3-rc",
    samples: {
      build: sample(25.9, 1.6, 6),
      cold: sample(95, 11, 145),
      memory: sample(218, 6, 12),
      rate: sample(1365, 58),
    },
    findings: [
      "Incremental linking brought the median build below 26 s. P99 rose by 1.2 s from v1.2.",
      "Median startup fell to 95 ms, while cold cache misses pushed P99 to 280 ms, up from 209 ms in v1.2.",
      "Evicting unused graph nodes cut median memory use by 36 MB compared with v1.2.",
      "Batching file reads raised median throughput to 1,365 files/s, up 155 files/s from v1.2.",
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
      environment={environment}
    />
  )
}
