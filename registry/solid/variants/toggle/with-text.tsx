import { Toggle, ToggleGroup } from "@/components/ui/toggle"

function Example() {
  return (
    <div style={{ display: "grid", gap: "1rem", "justify-items": "center" }}>
      <ToggleGroup aria-label="Status filter" defaultValue={["open"]}>
        <Toggle value="open">Open</Toggle>
        <Toggle value="merged">Merged</Toggle>
        <Toggle value="closed">Closed</Toggle>
      </ToggleGroup>
      <Toggle variant="outline">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M8 2.5 9.7 6l3.8.5-2.8 2.6.7 3.8L8 11.1l-3.4 1.8.7-3.8L2.5 6.5 6.3 6Z" />
        </svg>
        Starred
      </Toggle>
    </div>
  )
}

export { Example }
