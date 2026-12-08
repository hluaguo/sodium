import { Toggle } from "@/components/ui/toggle"

function Example() {
  return (
    <div style={{ display: "flex", "align-items": "center", gap: "0.5rem" }}>
      <Toggle variant="outline" size="sm" aria-label="Pin small">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M8 10.5v3M5 2.5h6M6 2.5v3.25L4 8.5h8L10 5.75V2.5" />
        </svg>
      </Toggle>
      <Toggle variant="outline" size="md" aria-label="Pin medium">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M8 10.5v3M5 2.5h6M6 2.5v3.25L4 8.5h8L10 5.75V2.5" />
        </svg>
      </Toggle>
      <Toggle variant="outline" size="lg" aria-label="Pin large" defaultPressed>
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M8 10.5v3M5 2.5h6M6 2.5v3.25L4 8.5h8L10 5.75V2.5" />
        </svg>
      </Toggle>
    </div>
  )
}

export { Example }
