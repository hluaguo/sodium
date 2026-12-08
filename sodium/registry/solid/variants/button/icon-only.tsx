import { Button } from "@/components/ui/button"

function Example() {
  return (
    <div style={{ display: "flex", "flex-wrap": "wrap", "justify-content": "center", gap: "0.5rem" }}>
      <Button size="icon" variant="outline" aria-label="Filters">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M2.5 5h6m3 0h2M2.5 11h2m3 0h6" />
          <circle cx="10" cy="5" r="1.5" />
          <circle cx="6" cy="11" r="1.5" />
        </svg>
      </Button>
      <Button size="icon" variant="ghost" aria-label="Share">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M8 2.5v8M5 5.5l3-3 3 3M3.5 9.5v3a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-3" />
        </svg>
      </Button>
      <Button size="icon" variant="secondary" aria-label="More options">
        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <circle cx="3.5" cy="8" r="1.25" />
          <circle cx="8" cy="8" r="1.25" />
          <circle cx="12.5" cy="8" r="1.25" />
        </svg>
      </Button>
      <Button size="icon" variant="danger" aria-label="Delete">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M2.5 4.5h11M6.5 4.5V3h3v1.5M4 4.5l.5 9h7l.5-9" />
        </svg>
      </Button>
    </div>
  )
}

export { Example }
