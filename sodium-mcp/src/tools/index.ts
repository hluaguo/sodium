import { compare, capture, frame, inspect } from "./capture.ts"
import { components } from "./components.ts"
import { evaluate, network, open } from "./page.ts"
import { act, query, snapshot } from "./state.ts"

/** Every tool, in the order clients list them. */
export const tools = [open, inspect, snapshot, query, act, capture, frame, compare, network, evaluate, components]
