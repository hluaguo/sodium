import { Button } from "@/components/ui/button"

function Example() {
  return (
    <div style={{ display: "flex", "flex-wrap": "wrap", "justify-content": "center", gap: "0.5rem" }}>
      <Button disabled>Publish</Button>
      <Button variant="outline" disabled focusableWhenDisabled>
        Archive
      </Button>
    </div>
  )
}

export { Example }
