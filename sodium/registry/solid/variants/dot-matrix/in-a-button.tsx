import { Button } from "@/components/ui/button"
import { DotMatrix } from "@/components/ui/dot-matrix"

function Example() {
  const deploy = () => new Promise<void>((resolve) => setTimeout(resolve, 2000))
  return (
    <Button onClick={deploy} pendingAnnouncement="Deploying">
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
      <span data-show="pending">
        <DotMatrix size="sm" pattern="orbit" decorative />
      </span>
      Deploy
    </Button>
  )
}

export { Example }
