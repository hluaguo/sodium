import { Button } from "@/components/ui/button"

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function Example() {
  return (
    <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.5rem" }}>
      <Button onClick={() => wait(1200)} pendingAnnouncement="Deploying">
        <svg
          data-show="idle"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M8 2.5v8m-3.5-3.5L8 10.5 11.5 7M3 13.5h10" />
        </svg>
        <svg
          data-show="pending"
          data-sd-spinner
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M14 8a6 6 0 1 1-4.2-5.7" />
        </svg>
        Deploy
      </Button>
      <Button variant="outline">Preview</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="danger">Delete</Button>
    </div>
  )
}

export { Example }
