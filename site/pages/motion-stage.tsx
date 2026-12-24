import { createEffect, createSignal, For, onSettled, Show } from "solid-js"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { setSoundEnabled } from "@/lib/sodium-sound"
import { ResetIcon } from "../lib/icons"
import { tokenMs } from "../lib/motion"
import MotionScene from "./motion-scene"
import { scenes, type Playable } from "./motion-scenes"
import { lengthMs, waveform } from "./waveform"

const KEY = "sodium:sound"
const readSound = () => {
  try {
    return localStorage.getItem(KEY) !== "off"
  } catch {
    return true
  }
}
const timings = [
  "--sd-duration-fast",
  "--sd-duration",
  "--sd-duration-slow",
  "--sd-duration-spring",
  "--sd-duration-exit",
]

export default function MotionStage(props: { name: string; title: string }) {
  let stage!: HTMLDivElement
  const [sound, setSound] = createSignal(readSound())
  const [slow, setSlow] = createSignal(false)
  const [revision, setRevision] = createSignal(0)
  const steady = () => scenes[props.name]?.steady ?? !(props.name in scenes)
  createEffect(sound, (on) => {
    setSoundEnabled(on)
    try {
      localStorage.setItem(KEY, on ? "on" : "off")
    } catch {}
  })
  onSettled(() => () => setSoundEnabled(false))
  createEffect(
    () => slow() && !steady(),
    (slowed) => {
      for (const name of timings) stage.style.removeProperty(name)
      if (!slowed) return
      const values = timings.map((name) => tokenMs(stage, name) * 4 + "ms")
      timings.forEach((name, i) => stage.style.setProperty(name, values[i]!))
    },
  )
  const listen = ({ play }: Playable) => {
    setSoundEnabled(true)
    play()
    setSoundEnabled(sound())
  }
  return (
    <>
      <div class="motion-stage" ref={stage} role="group" aria-label={props.title + " example"}>
        <Show when={props.name + "/" + revision()} keyed>
          {(key) => <MotionScene name={key.split("/")[0]!} />}
        </Show>
      </div>
      <div class="motion-bar">
        <For each={scenes[props.name]?.sounds ?? []}>
          {(entry) => (
            <button
              type="button"
              class="motion-wave"
              aria-label={`Play ${entry.label}, ${lengthMs(entry.samples())} milliseconds`}
              onClick={() => listen(entry)}
            >
              <span innerHTML={waveform(entry.samples(), 20)} />
              {entry.label}
            </button>
          )}
        </For>
        <div class="motion-settings">
          <Show when={!steady()}>
            <label>
              <Switch size="sm" checked={slow()} onCheckedChange={(on) => setSlow(on)} />
              Slow
            </label>
          </Show>
          <Show when={props.name !== "sound"}>
            <label>
              <Switch size="sm" checked={sound()} onCheckedChange={(on) => setSound(on)} />
              Sound
            </label>
          </Show>
          <Button
            variant="ghost"
            size="icon"
            aria-label={"Reset " + props.title}
            onClick={() => setRevision((value) => value + 1)}
          >
            <ResetIcon />
          </Button>
        </div>
      </div>
    </>
  )
}
