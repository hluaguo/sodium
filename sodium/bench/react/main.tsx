/**
 * The React side: Sodium's React wrappers (registry/react) on @ui-sdk/react,
 * the same version and CSS as the Solid side. Only the framework differs.
 * Rows use React.memo and stable callbacks, the usual React optimizations.
 */
import { memo, useCallback, useState } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { createAgent } from "@ui-sdk/react/agent"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import "@registry/shared/styles/theme.css"
import "../bench.css"
import { install, label } from "../shared"
import { mode, REGIONS, type TaskState } from "../task"

const agent = createAgent()

// ---- Render benchmark app ----

type Row = { id: number; selected: boolean; enabled: boolean; name: string }
type Option = { value: string; label: string }
type State = { rows: Row[]; options: Option[]; selectOpen: boolean; selectValue: string | null }

let setState: (update: (s: State) => State) => void = () => {}

const patchRow = (id: number, patch: Partial<Row>) =>
  setState((s) => ({ ...s, rows: s.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))

const RowView = memo(function RowView(props: { row: Row }) {
  const { row } = props
  const onSelected = useCallback((v: unknown) => patchRow(row.id, { selected: v === true }), [row.id])
  const onEnabled = useCallback((v: boolean) => patchRow(row.id, { enabled: v }), [row.id])
  const onName = useCallback((v: string) => patchRow(row.id, { name: v }), [row.id])
  return (
    <div data-row="" className="row">
      <Checkbox aria-label={`${label(row.id)} selected`} checked={row.selected} onCheckedChange={onSelected} />
      <Switch aria-label={`${label(row.id)} enabled`} checked={row.enabled} onCheckedChange={onEnabled} />
      <Input aria-label={`${label(row.id)} name`} value={row.name} onValueChange={onName} />
      <Button size="sm" variant="outline">
        Save
      </Button>
    </div>
  )
})

function App() {
  const [state, set] = useState<State>({ rows: [], options: [], selectOpen: false, selectValue: null })
  setState = set
  return (
    <main>
      <div className="rows">
        {state.rows.map((row) => (
          <RowView key={row.id} row={row} />
        ))}
      </div>
      {state.options.length > 0 && (
        <Select
          items={state.options}
          open={state.selectOpen}
          onOpenChange={(open: boolean) => set((s) => ({ ...s, selectOpen: open }))}
          value={state.selectValue}
          onValueChange={(v: unknown) => set((s) => ({ ...s, selectValue: v as string | null }))}
        >
          <SelectTrigger aria-label="Big select" />
          <SelectContent>
            {state.options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </main>
  )
}

// ---- Agent task app: the same settings form as the Solid side ----

function TaskApp() {
  const [s, set] = useState<TaskState>({
    name: "Apollo",
    region: "eu-central",
    deploy: false,
    notify: false,
    saved: "",
  })
  return (
    <form className="task" aria-label="Project settings" onSubmit={(e) => e.preventDefault()}>
      <label className="field">
        <span>Project name</span>
        <Input value={s.name} onValueChange={(v: string) => set((x) => ({ ...x, name: v }))} />
      </label>
      <div>
        <Select
          items={REGIONS}
          value={s.region}
          onValueChange={(v: unknown) => set((x) => ({ ...x, region: v as string }))}
        >
          <SelectLabel>Region</SelectLabel>
          <SelectTrigger />
          <SelectContent>
            {REGIONS.map((r) => (
              <SelectItem key={r.value} value={r.value}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <label className="field-row">
        <span>Auto-deploy on push</span>
        <Switch checked={s.deploy} onCheckedChange={(v: boolean) => set((x) => ({ ...x, deploy: v }))} />
      </label>
      <label>
        <Checkbox checked={s.notify} onCheckedChange={(v: unknown) => set((x) => ({ ...x, notify: v === true }))} />
        Email me when a deploy fails
      </label>
      <Button onClick={() => set((x) => ({ ...x, saved: `Saved ${x.name} · ${x.region}` }))}>Save settings</Button>
      <output data-saved="">{s.saved}</output>
    </form>
  )
}

createRoot(document.getElementById("app")!).render(mode() === "task" ? <TaskApp /> : <App />)

const update = (fn: () => void) => flushSync(fn)

install(
  "react",
  {
    mount(n) {
      update(() =>
        setState((s) => ({
          ...s,
          rows: Array.from({ length: n }, (_, id) => ({ id, selected: false, enabled: false, name: label(id) })),
        })),
      )
    },
    clear() {
      update(() => setState((s) => ({ ...s, rows: [], options: [], selectOpen: false })))
    },
    toggleOne(i) {
      update(() =>
        setState((s) => ({ ...s, rows: s.rows.map((r) => (r.id === i ? { ...r, enabled: !r.enabled } : r)) })),
      )
    },
    toggleAll() {
      update(() => setState((s) => ({ ...s, rows: s.rows.map((r) => ({ ...r, enabled: !r.enabled })) })))
    },
    editEvery(step) {
      update(() =>
        setState((s) => ({
          ...s,
          rows: s.rows.map((r) => (r.id % step === 0 ? { ...r, name: `${label(r.id)} edited` } : r)),
        })),
      )
    },
    mountSelect(n) {
      update(() =>
        setState((s) => ({
          ...s,
          options: Array.from({ length: n }, (_, i) => ({ value: `o${i}`, label: `Option ${i}` })),
        })),
      )
    },
    openSelect() {
      update(() => setState((s) => ({ ...s, selectOpen: true })))
    },
    closeSelect() {
      update(() => setState((s) => ({ ...s, selectOpen: false })))
    },
    async agentAct(i) {
      const result = await agent.act({ steps: [{ ref: `${label(i)} enabled`, action: "setChecked", args: [true] }] })
      return result.ok
    },
  },
  agent,
)
