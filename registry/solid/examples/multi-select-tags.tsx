import { MultiSelectTags, type TagOption } from "@/components/ui/multi-select-tags"
const tags: TagOption[] = [
  { value: "design", label: "Design" },
  { value: "review", label: "Review" },
  { value: "frontend", label: "Frontend" },
  { value: "backend", label: "Backend" },
  { value: "docs", label: "Docs" },
]

export function Example(props: { disabled?: boolean; placeholder?: string } = {}) {
  return (
    <div style={{ width: "min(100%, 20rem)", "min-width": "0" }}>
      <MultiSelectTags
        items={tags}
        defaultValue={["design", "review"]}
        disabled={props.disabled}
        placeholder={props.placeholder ?? "Choose tags"}
      />
    </div>
  )
}
