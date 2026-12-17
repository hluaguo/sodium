import { createSignal } from "solid-js"
import { Button } from "@/components/ui/button"
import { SceneTitle, Setting, Stage, type DemoProps } from "../stage"
import { readOption, readPosition } from "../settings"
import { Board, departures, rhythms, stagger } from "./board"

export default function Departures(props: DemoProps) {
  const params = new URLSearchParams(location.search)
  const [rhythm, setRhythm] = createSignal(readOption(params, "rhythm", rhythms, "Ripple"))
  const [index, setIndex] = createSignal(Math.trunc(readPosition(params, "train", departures.length - 1, 0)))
  const step = () => stagger[rhythm()]
  function select(value: number) {
    props.onPlay?.()
    setIndex((value + departures.length) % departures.length)
  }
  function reset() {
    setIndex(0)
    setRhythm("Ripple")
  }
  function prompt() {
    return [
      "Build a monochrome railway departures board with Sodium Split Flap. Use eight columns and three rows for destination, time and platform, and status.",
      `Start with ${departures[index()].replaceAll("\n", " / ")}. Cycle through ${departures.map((d) => d.split("\n")[0]).join(", ")} using Previous and Next buttons.`,
      `Set --sd-split-flap-stagger to ${step()}ms. Flip only the changing tiles, with hinged faces that settle before the screen reader announces the message. Use a fade for reduced motion.`,
      "Use Agent Bridge to set the initial message. With Sodium MCP, press Next and Previous before the tiles settle and check the final message matches the starting train.",
    ].join(" ")
  }
  return (
    <Stage
      {...props}
      question="Should every tile flip at once?"
      hint="Switch trains and watch which tiles stay still."
      reset={reset}
      query={() => new URLSearchParams({ train: String(index()), rhythm: rhythm().toLowerCase() })}
      prompt={prompt}
      art={
        <div class="departure-scene">
          <SceneTitle title="Split Flap">
            0{index() + 1} / 0{departures.length}
          </SceneTitle>
          <Board value={index()} rhythm={rhythm()} change={select} />
        </div>
      }
    >
      <div class="play-paths">
        <Button variant="outline" onClick={() => select(index() - 1)}>
          Previous train
        </Button>
        <Button variant="outline" onClick={() => select(index() + 1)}>
          Next train
        </Button>
      </div>
      <Setting
        label="Flip rhythm"
        options={rhythms}
        value={rhythm()}
        change={(next) => {
          props.onAdjust?.()
          setRhythm(next)
          select(index() + 1)
        }}
      >
        {step() ? `Each tile starts ${step()} ms after its neighbor.` : "All changing tiles start together."} Try a new
        rhythm to flip to the next train.
      </Setting>
    </Stage>
  )
}
