import { TypeRing } from "@/components/ui/type-ring"

export function Example() {
  return (
    <TypeRing
      label="Circular typography"
      text="FIELD RECORDINGS · SIDE A"
      center={() => (
        <div style={{ fontSize: "clamp(1.75rem, 7vw, 3rem)", fontWeight: 650, letterSpacing: "-0.06em" }}>33⅓</div>
      )}
    />
  )
}
