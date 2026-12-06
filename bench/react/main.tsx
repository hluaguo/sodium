/**
 * The React side: the same ui-sdk components (@ui-sdk/react, same version as
 * Sodium's @ui-sdk/solid), wrapped exactly like Sodium wraps them, with the
 * same CSS. Only the framework differs. Rows use React.memo and stable
 * callbacks, the usual React optimizations.
 */
import { memo, useCallback, useState, type ReactNode } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { createAgent } from "@ui-sdk/react/agent"
import { Button as ButtonPrimitive } from "@ui-sdk/react/button"
import { Checkbox as CheckboxPrimitive, CheckboxIndicator } from "@ui-sdk/react/checkbox"
import { Input as InputPrimitive } from "@ui-sdk/react/input"
import {
  Select,
  SelectContent as SelectContentPrimitive,
  SelectItem as SelectItemPrimitive,
  SelectItemIndicator,
  SelectLabel,
  SelectTrigger as SelectTriggerPrimitive,
  SelectValue,
} from "@ui-sdk/react/select"
import { Switch as SwitchPrimitive, SwitchThumb } from "@ui-sdk/react/switch"
import "@registry/styles/theme.css"
import "@registry/ui/button.css"
import "@registry/ui/checkbox.css"
import "@registry/ui/input.css"
import "@registry/ui/select.css"
import "@registry/ui/switch.css"
import "../bench.css"
import { install, label } from "../shared"
import { mode, REGIONS, type TaskState } from "../task"

const agent = createAgent()

// ---- Sodium's wrappers, ported one to one ----

function Checkbox(props: React.ComponentProps<typeof CheckboxPrimitive>) {
  return (
    <CheckboxPrimitive {...props}>
      <CheckboxIndicator keepMounted aria-hidden="true">
        <svg data-show="checked" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
        <svg data-show="indeterminate" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
          <path d="M4 8h8" />
        </svg>
      </CheckboxIndicator>
    </CheckboxPrimitive>
  )
}

function Switch(props: React.ComponentProps<typeof SwitchPrimitive>) {
  return (
    <SwitchPrimitive data-size="md" {...props}>
      <SwitchThumb />
    </SwitchPrimitive>
  )
}

function Input(props: React.ComponentProps<typeof InputPrimitive>) {
  return <InputPrimitive data-size="md" {...props} />
}

function Button(props: React.ComponentProps<typeof ButtonPrimitive> & { variant?: string; size?: string }) {
  const { variant = "primary", size = "md", ...rest } = props
  return <ButtonPrimitive data-variant={variant} data-size={size} {...rest} />
}

function SelectTrigger(props: React.ComponentProps<typeof SelectTriggerPrimitive>) {
  return (
    <SelectTriggerPrimitive {...props}>
      <SelectValue />
      <svg data-sd-chevron viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m5 6.5 3 3 3-3" />
      </svg>
    </SelectTriggerPrimitive>
  )
}

function SelectContent(props: React.ComponentProps<typeof SelectContentPrimitive>) {
  return <SelectContentPrimitive sideOffset={6} {...props} />
}

function SelectItem(props: React.ComponentProps<typeof SelectItemPrimitive> & { children: ReactNode }) {
  const { children, ...rest } = props
  return (
    <SelectItemPrimitive {...rest}>
      {children}
      <SelectItemIndicator aria-hidden="true">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
      </SelectItemIndicator>
    </SelectItemPrimitive>
  )
}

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
  const [s, set] = useState<TaskState>({ name: "Apollo", region: "eu-central", deploy: false, notify: false, saved: "" })
  return (
    <form className="task" aria-label="Project settings" onSubmit={(e) => e.preventDefault()}>
      <label className="field">
        <span>Project name</span>
        <Input value={s.name} onValueChange={(v: string) => set((x) => ({ ...x, name: v }))} />
      </label>
      <div>
        <Select items={REGIONS} value={s.region} onValueChange={(v: unknown) => set((x) => ({ ...x, region: v as string }))}>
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

install("react", {
  mount(n) {
    update(() => setState((s) => ({ ...s, rows: Array.from({ length: n }, (_, id) => ({ id, selected: false, enabled: false, name: label(id) })) })))
  },
  clear() {
    update(() => setState((s) => ({ ...s, rows: [], options: [], selectOpen: false })))
  },
  toggleOne(i) {
    update(() => setState((s) => ({ ...s, rows: s.rows.map((r) => (r.id === i ? { ...r, enabled: !r.enabled } : r)) })))
  },
  toggleAll() {
    update(() => setState((s) => ({ ...s, rows: s.rows.map((r) => ({ ...r, enabled: !r.enabled })) })))
  },
  editEvery(step) {
    update(() => setState((s) => ({ ...s, rows: s.rows.map((r) => (r.id % step === 0 ? { ...r, name: `${label(r.id)} edited` } : r)) })))
  },
  mountSelect(n) {
    update(() => setState((s) => ({ ...s, options: Array.from({ length: n }, (_, i) => ({ value: `o${i}`, label: `Option ${i}` })) })))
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
}, agent)
