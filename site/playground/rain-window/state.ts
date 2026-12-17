import { readOption, readPosition } from "../settings.ts"

export const sleepModes = ["Light", "Original", "Deep"] as const
export type Sleep = (typeof sleepModes)[number]
export const limits = {
  Light: { wake: 60, sleep: 37 },
  Original: { wake: 85, sleep: 57 },
  Deep: { wake: 97, sleep: 78 },
}

export function windowState(open: number, mode: Sleep, wasAwake: boolean) {
  const { wake, sleep } = limits[mode]
  const awake = open >= wake || (open > sleep && wasAwake)
  return { open, mode, awake }
}

type WindowState = ReturnType<typeof windowState>

export function readWindow(params: URLSearchParams) {
  const mode = readOption(params, "sleep", sleepModes, "Original")
  return windowState(Math.round(readPosition(params, "open", 100, 70)), mode, params.get("cat") === "awake")
}

export function shareWindow(state: WindowState) {
  return new URLSearchParams({
    open: String(state.open),
    cat: state.awake ? "awake" : "asleep",
    sleep: state.mode.toLowerCase(),
  })
}

export function windowPrompt(state: WindowState) {
  const { wake, sleep } = limits[state.mode]
  const cat = (awake: boolean) => (awake ? "awake" : "asleep")
  const result = (wasAwake: boolean) => cat(windowState(70, state.mode, wasAwake).awake)
  return [
    "Build a draggable window with Sodium Slider. Frame a rainy blue harbor with warm pixel art, a brass handle and a ginger cat on the sill.",
    `Start ${state.open}% open with the cat ${cat(state.awake)}. Wake it at ${wake}% and put it back to sleep at ${sleep}%. Keep its previous state in between.`,
    "As the window opens, lift the curtain a beat behind the handle and make the rain louder and clearer. Enable audio only after a gesture and include mute, keyboard controls and a still scene for reduced motion.",
    `Use Agent Bridge to set the opening to 0%, then use Sodium MCP to drag to 70%. The cat should be ${result(false)}. Repeat from 100% and check that it is ${result(true)}.`,
  ].join(" ")
}
