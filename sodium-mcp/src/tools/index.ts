import { components } from "./components.ts"

export async function loadTools(toolset: "all" | "browser" | "registry") {
  if (toolset === "registry") return [components]
  const [{ compare, capture, frame, inspect }, { evaluate, network, open }, { act, query, snapshot }] =
    await Promise.all([import("./capture.ts"), import("./page.ts"), import("./state.ts")])
  const browser = [open, inspect, snapshot, query, act, capture, frame, compare, network, evaluate]
  return toolset === "browser" ? browser : [...browser, components]
}
