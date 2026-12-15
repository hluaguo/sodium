import { createSignal, Show } from "solid-js"
import { DesignPreview, type DesignPin, type PreviewElementSpec } from "@/components/ui/design-preview"

const elements: PreviewElementSpec[] = [
  {
    id: "title",
    label: "Checkout",
    slot: "heading",
    selector: "#checkout h1",
    bounds: { width: 384, height: 40 },
    styles: { font: "600 28px Geist", padding: "0", radius: "0", contrast: "16.8:1" },
  },
  {
    id: "plan",
    label: "Studio Pro\n$24 / month",
    slot: "summary",
    selector: '#checkout [data-slot="summary"]',
    bounds: { width: 384, height: 48 },
    styles: { font: "500 16px Geist", padding: "0", radius: "0", contrast: "16.8:1" },
  },
  {
    id: "email",
    label: "Billing email\nteam@example.com",
    slot: "input",
    selector: '#checkout input[type="email"]',
    bounds: { width: 384, height: 68 },
    styles: { font: "400 14px Geist", padding: "0", radius: "12px", contrast: "6.1:1" },
  },
  {
    id: "subscribe",
    label: "Start subscription",
    slot: "button",
    selector: '#checkout button[type="submit"]',
    bounds: { width: 384, height: 40 },
    styles: { font: "500 14px Geist", padding: "0 16px", radius: "12px", contrast: "16.8:1" },
    issue: "Increase the touch target from 40 to 44px.",
  },
  {
    id: "terms",
    label: "Secure checkout · Cancel anytime",
    slot: "caption",
    selector: "#checkout footer",
    bounds: { width: 384, height: 24 },
    styles: { font: "400 12px Geist", padding: "0", radius: "0", contrast: "6.1:1" },
  },
]

export function Example() {
  const [sent, setSent] = createSignal<DesignPin | null>(null)
  return (
    <div style={{ width: "min(100%, 64rem)", "min-width": 0 }}>
      <DesignPreview
        url="http://localhost:5173/checkout"
        elements={elements}
        defaultTheme={globalThis.document?.documentElement.dataset.theme === "dark" ? "dark" : "light"}
        onPinChange={() => setSent(null)}
        onSendPin={setSent}
      />
      <Show when={sent()}>
        {(pin) => (
          <output
            style={{
              display: "block",
              padding: "0.75rem",
              "font-size": "var(--sd-text-sm)",
              "overflow-wrap": "anywhere",
            }}
          >
            Sent {pin().slot} · {pin().viewport} · {pin().theme}
            {pin().note && ` — ${pin().note}`}
          </output>
        )}
      </Show>
    </div>
  )
}
