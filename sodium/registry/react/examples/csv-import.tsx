"use client"
import { useState } from "react"
import { CsvImport, type CsvDataset } from "@/components/ui/csv-import"

const sample = `Station,Route,Minutes
Harbor,Blue,18
"Gardens, East",Green,24
Central,Blue,12
North Park,Red,31`

export function Example() {
  const [data, setData] = useState<CsvDataset>()
  return (
    <div style={{ display: "grid", gap: "1rem", width: "min(100%, 36rem)", minWidth: "0" }}>
      <CsvImport
        defaultValue={sample}
        defaultName="stops.csv"
        onImport={(next) => {
          setData(next)
        }}
      />
      {data && (
        <p style={{ margin: "0", fontSize: "0.875rem", overflowWrap: "anywhere" }}>
          {data.name} · {data.columns.join(", ")}
        </p>
      )}
    </div>
  )
}
