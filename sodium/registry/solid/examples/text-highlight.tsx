import { createSignal, onCleanup } from "solid-js"
import { TextHighlight, type HighlightVariant, type HighlightTone } from "@/components/ui/text-highlight"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { Button } from "@/components/ui/button"

export function Example() {
  const [variant, setVariant] = createSignal<HighlightVariant>("highlight")
  const [tone, setTone] = createSignal<HighlightTone>("neutral")
  const [active, setActive] = createSignal([true, true, true])
  const update = (index: number, value: boolean) =>
    setActive((current) => current.map((mark, i) => (i === index ? value : mark)))
  let replayTimer: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => clearTimeout(replayTimer))
  return (
    <div style={{ display: "grid", gap: "1rem", "max-width": "24rem", width: "min(100%, calc(100vw - 5rem))" }}>
      <p style={{ "line-height": "1.9", margin: "0" }}>
        This release improves{" "}
        <TextHighlight
          style={{ "--sd-text-highlight-fill-strength": "0.4" }}
          variant={variant()}
          tone={tone()}
          trigger="manual"
          active={active()[0]}
          onActiveChange={(value) => {
            update(0, value)
          }}
        >
          fast previews and accessible keyboard navigation
        </TextHighlight>
        . Review the{" "}
        <TextHighlight
          style={{ "--sd-text-highlight-fill-strength": "0.4" }}
          variant={variant()}
          tone="warning"
          trigger="manual"
          active={active()[1]}
          onActiveChange={(value) => {
            update(1, value)
          }}
        >
          breaking changes
        </TextHighlight>{" "}
        and confirm{" "}
        <TextHighlight
          style={{ "--sd-text-highlight-fill-strength": "0.4" }}
          variant={variant()}
          tone="success"
          trigger="manual"
          active={active()[2]}
          onActiveChange={(value) => {
            update(2, value)
          }}
        >
          migration readiness
        </TextHighlight>
        .
      </p>
      <SegmentedControl
        aria-label="Highlight variant"
        value={variant()}
        onValueChange={(value) => {
          if (value) setVariant(value)
        }}
      >
        <SegmentedControlItem value="highlight">Highlight</SegmentedControlItem>
        <SegmentedControlItem value="underline">Underline</SegmentedControlItem>
        <SegmentedControlItem value="outline">Outline</SegmentedControlItem>
      </SegmentedControl>
      <SegmentedControl
        aria-label="Highlight tone"
        size="sm"
        value={tone()}
        onValueChange={(value) => {
          if (value) setTone(value)
        }}
      >
        <SegmentedControlItem
          value="neutral"
          style={{ "padding-inline": "4px", "font-size": "var(--sd-text-xs)", "white-space": "nowrap" }}
        >
          Neutral
        </SegmentedControlItem>
        <SegmentedControlItem
          value="warning"
          style={{ "padding-inline": "4px", "font-size": "var(--sd-text-xs)", "white-space": "nowrap" }}
        >
          Warning
        </SegmentedControlItem>
        <SegmentedControlItem
          value="success"
          style={{ "padding-inline": "4px", "font-size": "var(--sd-text-xs)", "white-space": "nowrap" }}
        >
          Success
        </SegmentedControlItem>
        <SegmentedControlItem
          value="danger"
          style={{ "padding-inline": "4px", "font-size": "var(--sd-text-xs)", "white-space": "nowrap" }}
        >
          Danger
        </SegmentedControlItem>
      </SegmentedControl>
      <Button
        variant="outline"
        onClick={() => {
          clearTimeout(replayTimer)
          setActive([false, false, false])
          const exit = getComputedStyle(document.documentElement).getPropertyValue("--sd-duration-exit").trim()
          replayTimer = setTimeout(
            () => setActive([true, true, true]),
            parseFloat(exit) * (exit.endsWith("ms") ? 1 : 1000),
          )
        }}
      >
        Replay highlights
      </Button>
    </div>
  )
}
