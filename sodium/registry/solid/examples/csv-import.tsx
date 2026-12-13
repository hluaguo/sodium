import { createSignal, Show } from "solid-js"
import { CsvImport, type CsvDataset } from "@/components/ui/csv-import"

const sample = `Station,Route,Minutes
Harbor,Blue,18
"Gardens, East",Green,24
Central,Blue,12
North Park,Red,31`

export function Example() {
  const [data, setData] = createSignal<CsvDataset>()
  return (
    <div style={{ display: "grid", gap: "1rem", width: "min(100%, 36rem)", "min-width": "0" }}>
      <CsvImport
        defaultValue={sample}
        defaultName="stops.csv"
        onImport={(next) => {
          setData(next)
        }}
      />
      <Show when={data()}>
        {(current) => (
          <p style={{ margin: "0", "font-size": "0.875rem", "overflow-wrap": "anywhere" }}>
            {current().name} · {current().columns.join(", ")}
          </p>
        )}
      </Show>
    </div>
  )
}
