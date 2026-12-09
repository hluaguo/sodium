import { Aurora } from "@/components/ui/aurora"
import { Button } from "@/components/ui/button"
export function Example() {
  return (
    <div style={{ width: "min(100%, 24rem, calc(100vw - 5.5rem))" }}>
      <Aurora edge="center" label="Ambient empty state">
        <div
          style={{
            display: "grid",
            gap: "0.75rem",
            "justify-items": "center",
            "text-align": "center",
            padding: "1.5rem 0",
          }}
        >
          <svg
            aria-hidden="true"
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
          >
            <rect x="4" y="4" width="16" height="16" rx="3" />
            <path d="M8 12h8m-4-4v8" />
          </svg>
          <strong>No projects yet</strong>
          <span>Create a project to get started.</span>
          <Button>Create first project</Button>
        </div>
      </Aurora>
    </div>
  )
}
