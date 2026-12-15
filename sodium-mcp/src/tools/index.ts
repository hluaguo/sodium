import { compare, capture, frame, inspect } from "./capture.ts"
import { components } from "./components.ts"
import { evaluate, network, open } from "./page.ts"
import { act, query, snapshot } from "./state.ts"

const browser = [open, inspect, snapshot, query, act, capture, frame, compare, network, evaluate]
const registry = [components]
export const tools = [...browser, ...registry]
export const toolsets = { all: tools, browser, registry }
