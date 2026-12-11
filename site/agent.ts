import { elementOf } from "@ui-sdk/core/observe"
import { createAgent, registerTools } from "@ui-sdk/solid/agent"

const agent = createAgent()

declare global {
  interface Window {
    sodiumAgent?: typeof agent
    sodiumElementOf?: typeof elementOf
  }
}

window.sodiumAgent = agent
window.sodiumElementOf = elementOf

registerTools(agent, { allow: () => true })

export { agent }
