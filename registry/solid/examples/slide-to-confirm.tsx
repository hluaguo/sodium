import { createSignal } from "solid-js"
import { SlideToConfirm } from "@/components/ui/slide-to-confirm"
import { Button } from "@/components/ui/button"

export function Example() {
  const [confirmed, setConfirmed] = createSignal(false)
  const [resetKey, setResetKey] = createSignal(0)
  return (
    <div
      style={{
        display: "grid",
        gap: "0.75rem",
        "justify-items": "center",
        width: "min(100%, 20rem)",
        "min-width": "0",
      }}
    >
      <SlideToConfirm
        label="Slide to publish release"
        confirmedLabel="Published"
        resetKey={resetKey()}
        onConfirm={() => setConfirmed(true)}
        onReset={() => setConfirmed(false)}
      />
      <span aria-live="polite" style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-xs)" }}>
        {confirmed() ? "Release published" : "Release pending"}
      </span>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          setResetKey((n) => n + 1)
          setConfirmed(false)
        }}
      >
        Reset release
      </Button>
    </div>
  )
}
