import { createSignal } from "solid-js"
import { NavigationRail, type NavigationRailSection } from "@/components/ui/navigation-rail"

const sections: NavigationRailSection[] = [
  {
    value: "primitives",
    label: "Primitives",
    routes: [
      { value: "button", label: "Button", href: "#button" },
      { value: "input", label: "Input", href: "#input" },
    ],
  },
  {
    value: "motion",
    label: "Motion",
    routes: [
      { value: "transitions", label: "Transitions", href: "#transitions" },
      { value: "springs", label: "Springs", href: "#springs" },
    ],
  },
  {
    value: "blocks",
    label: "Blocks",
    routes: [
      { value: "workspace", label: "Workspace", href: "#workspace" },
      { value: "overview", label: "Overview", href: "#overview" },
    ],
  },
]

export function Example(props: { orientation?: "horizontal" | "vertical" } = {}) {
  const [route, setRoute] = createSignal("button")
  const label = () => sections.flatMap((section) => section.routes).find((item) => item.value === route())?.label
  return (
    <div style={{ display: "grid", gap: "0.75rem", "justify-items": "center", "max-width": "100%", "min-width": "0" }}>
      <NavigationRail
        label="Product navigation"
        sections={sections}
        value={route()}
        onSelect={(item) => setRoute(item.value)}
        orientation={props.orientation}
      />
      <span aria-live="polite" style={{ "font-size": "var(--sd-text-sm)", color: "var(--sd-muted-fg)" }}>
        Selected route: {label()}
      </span>
    </div>
  )
}
