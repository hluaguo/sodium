import { elementOf } from "@ui-sdk/core/observe"
import { createAgent, registerTools } from "@ui-sdk/solid/agent"

/**
 * One agent bridge for the whole docs site. Every demo Sodium component on the page
 * registers with it, so the Agent tab and the home page demo read live state.
 * Docs chrome is wrapped in `data-agent-hidden`, so only demos show up.
 */
const agent = createAgent()

declare global {
  interface Window {
    sodiumAgent?: typeof agent
    sodiumElementOf?: typeof elementOf
  }
}

// Agents driving this site in a browser can call these from the console.
window.sodiumAgent = agent
window.sodiumElementOf = elementOf

// Browsers with WebMCP get snapshot/act/query as tools. Everything here is a
// demo with no real data, so every step is allowed. A real app should ask.
registerTools(agent, { allow: () => true })

export { agent }
