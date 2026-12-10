import { createSignal, For, onCleanup } from "solid-js"
import { TextHighlight, type HighlightVariant, type HighlightTone } from "@/components/ui/text-highlight"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select"

const tones = [
  { value: "neutral", label: "Neutral" },
  { value: "warning", label: "Warning" },
  { value: "success", label: "Success" },
  { value: "danger", label: "Danger" },
] satisfies { value: HighlightTone; label: string }[]

export function Example() {
  const [variant, setVariant] = createSignal<HighlightVariant>("highlight")
  const [tone, setTone] = createSignal<HighlightTone>("neutral")
  const [active, setActive] = createSignal(true)
  let replayTimer: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => clearTimeout(replayTimer))
  return (
    <div data-sd-highlight-demo="">
      <p data-sd-highlight-passage="">
        {"Before you publish, review the "}
        <TextHighlight
          variant={variant()}
          tone={tone()}
          trigger="manual"
          active={active()}
          onActiveChange={(next) => {
            setActive(next)
          }}
        >
          changes that affect existing projects
        </TextHighlight>
        .
      </p>
      <div data-sd-highlight-tools="">
        <SegmentedControl
          size="sm"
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
        <Select
          items={tones}
          value={tone()}
          onValueChange={(value) => {
            const chosen = tones.find((item) => item.value === value)
            if (chosen) setTone(chosen.value)
          }}
        >
          <SelectTrigger aria-label="Highlight tone" />
          <SelectContent>
            <For each={tones}>{(item) => <SelectItem value={item.value}>{item.label}</SelectItem>}</For>
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Replay highlights"
          onClick={() => {
            clearTimeout(replayTimer)
            setActive(false)
            const exit = getComputedStyle(document.documentElement).getPropertyValue("--sd-duration-exit").trim()
            replayTimer = setTimeout(() => setActive(true), parseFloat(exit) * (exit.endsWith("ms") ? 1 : 1000))
          }}
        >
          <svg
            viewBox="0 0 16 16"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3 7a5 5 0 1 1 .5 3.5M3 3v4h4" />
          </svg>
          Replay
        </Button>
      </div>
    </div>
  )
}
