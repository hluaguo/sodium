import { Button } from "@/components/ui/button"
import { createToaster, Toaster } from "@/components/ui/toast"

// Most apps render one <Toaster /> and call `toast()`. This example keeps its own queue.
const toaster = createToaster()

function Example() {
  return (
    <div style={{ display: "flex", gap: "0.5rem", "flex-wrap": "wrap", "justify-content": "center" }}>
      <Button
        variant="outline"
        onClick={() => toaster("Deployed Apollo", { description: "Live at apollo.sodium.dev", type: "success" })}
      >
        Success
      </Button>
      <Button
        variant="outline"
        onClick={() => toaster("Build failed", { description: "Type error in app.tsx:42", type: "error" })}
      >
        Error
      </Button>
      <Button variant="outline" onClick={() => toaster("Project archived", { action: { label: "Undo" } })}>
        With action
      </Button>
      <Toaster toaster={toaster} />
    </div>
  )
}

export { Example }
