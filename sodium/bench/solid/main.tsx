import { createStore, flush, For, Show } from "solid-js"
import { render } from "@solidjs/web"
import { createAgent } from "@ui-sdk/solid/agent"
import "@registry/shared/styles/theme.css"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import "../bench.css"
import { install, label } from "../shared"
import { mode, REGIONS } from "../task"

const agent = createAgent()

type Row = { id: number; selected: boolean; enabled: boolean; name: string }
type Option = { value: string; label: string }

const [state, setState] = createStore({
  rows: [] as Row[],
  options: [] as Option[],
  selectOpen: false,
  selectValue: null as string | null,
})

function App() {
  return (
    <main>
      <div class="rows">
        <For each={state.rows}>
          {(row) => (
            <div data-row class="row">
              <Checkbox
                aria-label={`${label(row.id)} selected`}
                checked={row.selected}
                onCheckedChange={(v) => setState((s) => void (s.rows[row.id].selected = v === true))}
              />
              <Switch
                aria-label={`${label(row.id)} enabled`}
                checked={row.enabled}
                onCheckedChange={(v) => setState((s) => void (s.rows[row.id].enabled = v))}
              />
              <Input
                aria-label={`${label(row.id)} name`}
                value={row.name}
                onValueChange={(v) => setState((s) => void (s.rows[row.id].name = v))}
              />
              <Button size="sm" variant="outline">
                Save
              </Button>
            </div>
          )}
        </For>
      </div>
      <Show when={state.options.length}>
        <Select
          items={state.options}
          open={state.selectOpen}
          onOpenChange={(open) => setState((s) => void (s.selectOpen = open))}
          value={state.selectValue}
          onValueChange={(v) => setState((s) => void (s.selectValue = v as string | null))}
        >
          <SelectTrigger aria-label="Big select" />
          <SelectContent>
            <For each={state.options}>{(o) => <SelectItem value={o.value}>{o.label}</SelectItem>}</For>
          </SelectContent>
        </Select>
      </Show>
    </main>
  )
}

/** The agent task: the same settings form as the React side. */
function TaskApp() {
  const [s, set] = createStore({
    name: "Apollo",
    region: "eu-central" as string | null,
    deploy: false,
    notify: false,
    saved: "",
  })
  return (
    <form class="task" aria-label="Project settings" onSubmit={(e) => e.preventDefault()}>
      <label class="field">
        <span>Project name</span>
        <Input value={s.name} onValueChange={(v) => set((x) => void (x.name = v))} />
      </label>
      <div>
        <Select items={REGIONS} value={s.region} onValueChange={(v) => set((x) => void (x.region = v as string))}>
          <SelectLabel>Region</SelectLabel>
          <SelectTrigger />
          <SelectContent>
            <For each={REGIONS}>{(r) => <SelectItem value={r.value}>{r.label}</SelectItem>}</For>
          </SelectContent>
        </Select>
      </div>
      <label class="field-row">
        <span>Auto-deploy on push</span>
        <Switch checked={s.deploy} onCheckedChange={(v) => set((x) => void (x.deploy = v))} />
      </label>
      <label>
        <Checkbox checked={s.notify} onCheckedChange={(v) => set((x) => void (x.notify = v === true))} />
        Email me when a deploy fails
      </label>
      <Button onClick={() => set((x) => void (x.saved = `Saved ${x.name} · ${x.region}`))}>Save settings</Button>
      <output data-saved="">{s.saved}</output>
    </form>
  )
}

render(() => (mode() === "task" ? <TaskApp /> : <App />), document.getElementById("app")!)

install(
  "solid",
  {
    mount(n) {
      setState((s) => {
        s.rows = Array.from({ length: n }, (_, id) => ({ id, selected: false, enabled: false, name: label(id) }))
      })
      flush()
    },
    clear() {
      setState((s) => {
        s.rows = []
        s.options = []
        s.selectOpen = false
      })
      flush()
    },
    toggleOne(i) {
      setState((s) => void (s.rows[i].enabled = !s.rows[i].enabled))
      flush()
    },
    toggleAll() {
      setState((s) => {
        for (const row of s.rows) row.enabled = !row.enabled
      })
      flush()
    },
    editEvery(step) {
      setState((s) => {
        for (let i = 0; i < s.rows.length; i += step) s.rows[i].name = `${label(i)} edited`
      })
      flush()
    },
    mountSelect(n) {
      setState((s) => {
        s.options = Array.from({ length: n }, (_, i) => ({ value: `o${i}`, label: `Option ${i}` }))
      })
      flush()
    },
    openSelect() {
      setState((s) => void (s.selectOpen = true))
      flush()
    },
    closeSelect() {
      setState((s) => void (s.selectOpen = false))
      flush()
    },
    async agentAct(i) {
      const result = await agent.act({ steps: [{ ref: `${label(i)} enabled`, action: "setChecked", args: [true] }] })
      flush()
      return result.ok
    },
  },
  agent,
)
