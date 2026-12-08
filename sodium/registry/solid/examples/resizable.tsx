import { Resizable, ResizableHandle, ResizablePanel } from "@/components/ui/resizable"

function Example(props: { orientation?: "horizontal" | "vertical"; disabled?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%, 27rem)" }}>
      <Resizable
        aria-label="Workspace layout"
        orientation={props.orientation ?? "horizontal"}
        disabled={props.disabled}
        style={{ height: "13rem" }}
      >
        <ResizablePanel defaultSize={35} minSize={20} collapsible>
          <strong>Files</strong>
          <div style={{ display: "grid", gap: "0.375rem", "margin-top": "0.75rem", color: "var(--sd-muted-fg)" }}>
            <span>project.md</span>
            <span>notes.txt</span>
            <span>tasks.json</span>
          </div>
        </ResizablePanel>
        <ResizableHandle aria-label="Resize files panel" />
        <ResizablePanel defaultSize={65} minSize={30}>
          <strong>Workspace</strong>
          <p style={{ margin: "0.75rem 0 0", color: "var(--sd-muted-fg)" }}>
            Drag the divider or focus it and use the arrow keys.
          </p>
        </ResizablePanel>
      </Resizable>
    </div>
  )
}

export { Example }
