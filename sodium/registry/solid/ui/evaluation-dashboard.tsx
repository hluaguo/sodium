import { createSignal, For } from "solid-js"
import { Button } from "@/components/ui/button"
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select"
import { AnimatedNumber } from "@/components/ui/animated-number"
import type { EvalCase } from "@/lib/sodium-evaluation-dashboard"
import "./block-layout.css"
import "./evaluation-dashboard.css"

export type { EvalCase } from "@/lib/sodium-evaluation-dashboard"

export type EvaluationDashboardProps = {
  title?: string
  baselineLabel?: string
  candidateLabel?: string
  targetScore?: number
  initialCases?: EvalCase[]
  onReview?: (id: string, review: "pass" | "fail") => void
}
const filters = [
  { value: "all", label: "All cases" },
  { value: "pending", label: "Needs review" },
  { value: "pass", label: "Passed" },
  { value: "fail", label: "Failed" },
]

/** Centers of equal columns across the 920-unit chart, so the HTML labels below line up exactly. */
function columnX(index: number, count: number) {
  return (920 * (2 * index + 1)) / (2 * count)
}

function yForScore(score: number) {
  const clamped = Math.max(50, Math.min(100, score))
  return 104 - ((clamped - 50) / 50) * 84
}

export function EvaluationDashboard(props: EvaluationDashboardProps = {}) {
  const [items, setItems] = createSignal(() => props.initialCases ?? [])
  const [filter, setFilter] = createSignal(() => "all")
  const [selected, setSelected] = createSignal(() => "")

  const visible = () => items().filter((item) => filter() === "all" || item.review === filter())
  const current = () => visible().find((item) => item.id === selected()) ?? visible()[0]
  const baseline = () => props.baselineLabel ?? "Baseline"
  const candidate = () => props.candidateLabel ?? "Candidate"
  const average = (key: "baseline" | "candidate") =>
    items().length ? items().reduce((sum, row) => sum + row[key], 0) / items().length : 0
  const reviewedCount = () => items().filter((row) => row.review !== "pending").length
  const deltaAverage = () => average("candidate") - average("baseline")

  function review(value: "pass" | "fail") {
    const id = current()?.id
    if (!id) return
    props.onReview?.(id, value)
    setItems((old) => old.map((row) => (row.id === id ? { ...row, review: value } : row)))
  }

  return (
    <section data-sodium-block="evaluation-dashboard" data-block-shell="" aria-label="Evaluation dashboard">
      <header data-block-topbar="">
        <div data-block-title-group="">
          <h2>{props.title ?? "Evaluation"}</h2>
          <span data-block-mono="" data-block-xs="">
            {baseline()} → {candidate()}
          </span>
        </div>
        <div data-block-select="">
          <Select
            items={filters}
            value={filter()}
            onValueChange={(value) => {
              if (value) setFilter(value)
            }}
          >
            <SelectTrigger aria-label="Case filter" />
            <SelectContent>
              <For each={filters}>{(item) => <SelectItem value={item.value}>{item.label}</SelectItem>}</For>
            </SelectContent>
          </Select>
        </div>
      </header>

      <div data-block-kpi-band="">
        <div data-block-kpi="">
          <span data-block-xs="">Baseline score</span>
          <strong>
            <AnimatedNumber value={average("baseline")} fractionDigits={1} suffix="%" label="Baseline score" />
          </strong>
          <span data-block-xs="">{baseline()}</span>
        </div>
        <div data-block-kpi="">
          <span data-block-xs="">Candidate score</span>
          <strong>
            <AnimatedNumber value={average("candidate")} fractionDigits={1} suffix="%" label="Candidate score" />
          </strong>
          <span
            data-block-xs=""
            data-block-success={deltaAverage() >= 0 ? "" : undefined}
            data-block-danger={deltaAverage() < 0 ? "" : undefined}
          >
            {`${deltaAverage() >= 0 ? "+" : ""}${deltaAverage().toFixed(1)} pts`}
          </span>
        </div>
        <div data-block-kpi="">
          <span data-block-xs="">Reviewed</span>
          <strong>
            {reviewedCount()}/{items().length}
          </strong>
          <span data-block-xs="">{items().length - reviewedCount()} pending</span>
        </div>
      </div>

      <div data-block-eval-chart="">
        <div data-block-row="">
          <span data-block-xs="">Score by case</span>
          <span data-block-xs="" data-block-mono="">
            {baseline()} → {candidate()}
            {props.targetScore !== undefined ? ` · ${props.targetScore}% target` : ""}
          </span>
        </div>
        {/* Geometry stretches to the full width; strokes and round-capped dots keep their size. */}
        <svg
          data-block-eval-svg=""
          viewBox="0 0 920 112"
          preserveAspectRatio="none"
          role="group"
          aria-label={`Score delta chart comparing baseline ${baseline()} and candidate ${candidate()}`}
        >
          {props.targetScore !== undefined ? (
            <line
              x1="24"
              y1={yForScore(props.targetScore)}
              x2="896"
              y2={yForScore(props.targetScore)}
              stroke="var(--sd-border)"
              stroke-width="1"
              stroke-dasharray="4 4"
              vector-effect="non-scaling-stroke"
            />
          ) : null}
          <For each={visible()}>
            {(item, idx) => {
              const x = () => columnX(idx(), visible().length)
              const yBase = () => yForScore(item.baseline)
              const yCand = () => yForScore(item.candidate)
              const toneColor = () => (item.candidate >= item.baseline ? "var(--sd-success)" : "var(--sd-danger)")
              return (
                <g
                  data-block-eval-hit=""
                  role="button"
                  tabindex="0"
                  aria-label={`Inspect ${item.id}, ${item.name}, ${item.baseline}% to ${item.candidate}%`}
                  aria-pressed={current()?.id === item.id ? "true" : "false"}
                  onClick={() => setSelected(item.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault()
                      setSelected(item.id)
                    }
                  }}
                >
                  <rect
                    x={(920 * idx()) / visible().length}
                    y="0"
                    width={920 / visible().length}
                    height="112"
                    fill="transparent"
                  />
                  <line
                    data-block-eval-stem=""
                    x1={x()}
                    y1={yBase()}
                    x2={x()}
                    y2={yCand()}
                    stroke={toneColor()}
                    stroke-width="2"
                    stroke-linecap="round"
                    vector-effect="non-scaling-stroke"
                  />
                  <line
                    x1={x()}
                    y1={yBase()}
                    x2={x()}
                    y2={yBase()}
                    stroke="var(--sd-muted-fg)"
                    stroke-width="9"
                    stroke-linecap="round"
                    vector-effect="non-scaling-stroke"
                  />
                  <line
                    x1={x()}
                    y1={yBase()}
                    x2={x()}
                    y2={yBase()}
                    stroke="var(--sd-surface)"
                    stroke-width="6"
                    stroke-linecap="round"
                    vector-effect="non-scaling-stroke"
                  />
                  <line
                    data-block-eval-dot=""
                    x1={x()}
                    y1={yCand()}
                    x2={x()}
                    y2={yCand()}
                    stroke={toneColor()}
                    stroke-width={current()?.id === item.id ? "12" : "10"}
                    stroke-linecap="round"
                    vector-effect="non-scaling-stroke"
                  />
                </g>
              )
            }}
          </For>
        </svg>
        <div
          data-block-eval-labels=""
          aria-hidden="true"
          style={{ "grid-template-columns": `repeat(${Math.max(1, visible().length)}, minmax(0, 1fr))` }}
        >
          <For each={visible()}>
            {(item) => <span data-active={current()?.id === item.id ? "" : undefined}>{item.id}</span>}
          </For>
        </div>
      </div>

      <div data-block-main-side="">
        <div data-block-pane="flush">
          <div data-block-table-wrap="">
            <table data-block-table="">
              <thead>
                <tr>
                  <th>Test case</th>
                  <th>{baseline()}</th>
                  <th>{candidate()}</th>
                  <th>Review</th>
                </tr>
              </thead>
              <tbody>
                <For each={visible()}>
                  {(item) => {
                    const delta = () => item.candidate - item.baseline
                    return (
                      <tr
                        data-current={current()?.id === item.id ? "" : undefined}
                        data-regressed={delta() < 0 ? "" : undefined}
                      >
                        <td>
                          <Button variant="ghost" onClick={() => setSelected(item.id)}>
                            {item.name}
                          </Button>
                        </td>
                        <td data-block-mono="" data-block-muted="">
                          {item.baseline}%
                        </td>
                        <td
                          data-block-mono=""
                          data-block-success={delta() > 0 ? "" : undefined}
                          data-block-danger={delta() < 0 ? "" : undefined}
                        >
                          {item.candidate}%
                        </td>
                        <td>
                          <span data-block-inline="" data-block-xs="">
                            <span
                              data-block-dot={
                                item.review === "pass" ? "success" : item.review === "fail" ? "danger" : ""
                              }
                              aria-hidden="true"
                            />
                            <span>
                              {item.review === "pending" ? "Pending" : item.review === "pass" ? "Pass" : "Fail"}
                            </span>
                          </span>
                        </td>
                      </tr>
                    )
                  }}
                </For>
              </tbody>
            </table>
            {!visible().length ? (
              <div data-block-pane="">
                <p data-block-muted="">No matching cases.</p>
              </div>
            ) : null}
          </div>
        </div>

        <aside data-block-pane="rail">
          {current() ? (
            <div data-block-inspector="">
              <div data-block-row="">
                <span data-block-mono="" data-block-xs="">
                  {current()!.id}
                </span>
                <span
                  data-block-mono=""
                  data-block-xs=""
                  data-block-success={current()!.candidate >= current()!.baseline ? "" : undefined}
                  data-block-danger={current()!.candidate < current()!.baseline ? "" : undefined}
                >
                  {`${current()!.baseline}% → ${current()!.candidate}%`}
                </span>
              </div>

              <div data-block-compact="">
                <h3>{current()!.name}</h3>
                <p data-block-muted="">{current()!.detail}</p>
              </div>

              {current()!.baselineOutput ? (
                <div data-block-note="">
                  <span data-block-mono="" data-block-xs="">
                    {baseline()}
                  </span>
                  <p data-block-xs="">{current()!.baselineOutput}</p>
                </div>
              ) : null}

              {current()!.candidateOutput ? (
                <div data-block-note={current()!.candidate >= current()!.baseline ? "success" : "danger"}>
                  <span data-block-mono="" data-block-xs="">
                    {candidate()}
                  </span>
                  <p data-block-xs="">{current()!.candidateOutput}</p>
                </div>
              ) : null}

              <div data-block-actions="">
                <Button variant="outline" size="sm" onClick={() => review("fail")}>
                  Mark fail
                </Button>
                <Button size="sm" onClick={() => review("pass")}>
                  Mark pass
                </Button>
              </div>
            </div>
          ) : (
            <p data-block-muted="">Select a case to review.</p>
          )}
        </aside>
      </div>
    </section>
  )
}
