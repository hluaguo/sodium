import { ShineText } from "@/components/ui/shine-text"
export function Example() {
  return (
    <div
      style={{
        border: "1px solid var(--sd-border)",
        "border-radius": "var(--sd-radius-2xl)",
        padding: "0.5rem 1rem",
        "font-size": "var(--sd-text-sm)",
      }}
    >
      <ShineText
        style={{
          "--sd-shine-contrast": "light-dark(oklch(0.50 0 0), oklch(0.92 0 0))",
          "--sd-shine-width": "20%",
          "--sd-shine-period": "calc(var(--sd-duration-pulse) * 5)",
        }}
      >
        New: Sodium MCP
      </ShineText>
    </div>
  )
}
