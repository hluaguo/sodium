import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"

function Example() {
  return (
    <div style={{ display: "grid", gap: "1rem", "justify-items": "center" }}>
      <SegmentedControl aria-label="Environment" defaultValue="preview">
        <SegmentedControlItem value="development">Development</SegmentedControlItem>
        <SegmentedControlItem value="preview">Preview</SegmentedControlItem>
        <SegmentedControlItem value="production" disabled>
          Production
        </SegmentedControlItem>
      </SegmentedControl>
      <SegmentedControl aria-label="Plan interval" defaultValue="yearly" disabled>
        <SegmentedControlItem value="monthly">Monthly</SegmentedControlItem>
        <SegmentedControlItem value="yearly">Yearly</SegmentedControlItem>
      </SegmentedControl>
    </div>
  )
}

export { Example }
