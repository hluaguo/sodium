import { Button } from "@/components/ui/button"

function Arrow() {
  return (
    <svg
      data-sd-button-arrow=""
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path data-sd-arrow-stem="" d="M3.5 8h8" />
      <path data-sd-arrow-head="" d="M8 4.5 11.5 8 8 11.5" />
    </svg>
  )
}

function Example() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0.5rem" }}>
      <Button>
        Start building
        <Arrow />
      </Button>
      <Button variant="outline">
        Read the docs
        <Arrow />
      </Button>
      <Button variant="ghost">
        See all blocks
        <Arrow />
      </Button>
    </div>
  )
}

export { Example }
