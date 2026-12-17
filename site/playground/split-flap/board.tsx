import { SplitFlap } from "@/components/ui/split-flap"
import "./board.css"

export const departures = ["KYOTO\n17:42 04\nON TIME", "TOKYO\n18:20 12\nBOARDING", "OSAKA\n19:05 06\nDELAYED"]
export const rhythms = ["Unison", "Ripple", "Wave"] as const
export type Rhythm = (typeof rhythms)[number]
export const stagger = { Unison: 0, Ripple: 28, Wave: 85 }

export function Board(props: { value: number; rhythm: Rhythm; change?: (value: number) => void }) {
  return (
    <div class="departure-board">
      <div class="departure-heading">
        <svg
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-width="1.5"
          fill="none"
          aria-hidden="true"
        >
          <rect x="5" y="2" width="14" height="16" rx="4" />
          <path d="M5 11h14M5 6h14M12 6v5M9 18l-4 4m10-4 4 4m-12-2h10M9 14.5h.1m5.9 0h.1" />
        </svg>
        Departures
      </div>
      <SplitFlap
        columns={8}
        messages={departures}
        value={props.value}
        onValueChange={props.change}
        label="Departures board"
        showControls={false}
        style={{ "--sd-split-flap-stagger": stagger[props.rhythm] + "ms" }}
      />
    </div>
  )
}
