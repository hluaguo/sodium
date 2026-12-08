import { createSignal } from "solid-js"
import {
  Toolbar,
  ToolbarButton,
  ToolbarToggleGroup,
  ToolbarToggleItem,
  ToolbarSeparator,
} from "@/components/ui/toolbar"

const icon = (d: string) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
)

export function Example() {
  const [formats, setFormats] = createSignal<string[]>(["Bold"])
  const [alignment, setAlignment] = createSignal<string[]>(["left"])
  return (
    <div style={{ display: "grid", gap: "0.75rem", "justify-items": "center" }}>
      <Toolbar aria-label="Formatting">
        <ToolbarButton
          aria-label="Clear formatting"
          onClick={() => {
            setFormats([])
            setAlignment(["left"])
          }}
        >
          {icon("M3 3h10M8 3 5 13m5-3 4 4m0-4-4 4")}
        </ToolbarButton>
        <ToolbarSeparator />
        <ToolbarToggleGroup aria-label="Text styles" multiple value={formats()} onValueChange={setFormats}>
          <ToolbarToggleItem value="Bold" aria-label="Bold">
            {icon("M4 8h5a3 3 0 0 1 0 6H4V2h4.5a3 3 0 0 1 0 6H4")}
          </ToolbarToggleItem>
          <ToolbarToggleItem value="Italic" aria-label="Italic">
            {icon("M7 2h6M3 14h6M10 2 6 14")}
          </ToolbarToggleItem>
          <ToolbarToggleItem value="Code" aria-label="Code">
            {icon("m5 4-4 4 4 4m6-8 4 4-4 4")}
          </ToolbarToggleItem>
        </ToolbarToggleGroup>
        <ToolbarSeparator />
        <ToolbarToggleGroup
          aria-label="Alignment"
          deselectable={false}
          value={alignment()}
          onValueChange={setAlignment}
        >
          <ToolbarToggleItem value="left" aria-label="Align left">
            {icon("M2 4h12M2 8h8M2 12h10")}
          </ToolbarToggleItem>
          <ToolbarToggleItem value="center" aria-label="Align center">
            {icon("M2 4h12M4 8h8M3 12h10")}
          </ToolbarToggleItem>
          <ToolbarToggleItem value="right" aria-label="Align right">
            {icon("M2 4h12M6 8h8M4 12h10")}
          </ToolbarToggleItem>
        </ToolbarToggleGroup>
      </Toolbar>
      <span aria-live="polite" style={{ "font-size": "var(--sd-text-sm)", color: "var(--sd-muted-fg)" }}>
        {formats().join(", ") || "Plain text"} · {alignment()[0]} aligned
      </span>
    </div>
  )
}
