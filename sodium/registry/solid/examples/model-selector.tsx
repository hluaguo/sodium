import { ModelSelector, type ModelOption } from "@/components/ui/model-selector"
const models: ModelOption[] = [
  { value: "swift", label: "Swift", description: "Fast responses and quick tasks", mark: "S" },
  { value: "atlas", label: "Atlas", description: "Balanced reasoning and quality", mark: "A" },
  { value: "deep", label: "Deep", description: "Complex analysis and longer tasks", mark: "D" },
]

export function Example(props: { disabled?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%, 20rem)", "min-width": "0" }}>
      <ModelSelector models={models} defaultValue="atlas" disabled={props.disabled} />
    </div>
  )
}
