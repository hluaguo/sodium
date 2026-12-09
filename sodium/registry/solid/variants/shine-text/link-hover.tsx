import { ShineText } from "@/components/ui/shine-text"
export function Example() {
  return (
    <a
      href="#changelog"
      style={{ display: "inline-flex", gap: "0.5rem", "align-items": "center", color: "var(--sd-fg)" }}
      aria-label="Read the changelog"
    >
      <ShineText trigger="hover">Read the changelog</ShineText>
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
      >
        <path d="M4 12h15m-6-6 6 6-6 6" />
      </svg>
    </a>
  )
}
