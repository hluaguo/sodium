import { McpServer } from "@modelcontextprotocol/server"
import { version } from "./context.ts"
import { registerTools, type ToolContext } from "./tools/define.ts"
import { loadTools } from "./tools/index.ts"

export { createContext } from "./context.ts"

const browser = "Start with sodium_open. Reuse sodium_query targets. Compare by save_as name."
const INSTRUCTIONS = {
  all: browser + " Registry searches need no page.",
  browser,
  registry: "Match framework to the project. Live checks require --tools=all.",
}

export function parseToolset(value: unknown = process.env.SODIUM_MCP_TOOLS ?? "all") {
  if (value === "all" || value === "browser" || value === "registry") return value
  throw new Error(`Invalid --tools or SODIUM_MCP_TOOLS value '${String(value)}'. Expected all, browser or registry.`)
}

export async function createServer(context: ToolContext, toolset: keyof typeof INSTRUCTIONS = parseToolset()) {
  const server = new McpServer(
    { name: "sodium-mcp", title: "Sodium MCP", version },
    { capabilities: { tools: {} }, instructions: INSTRUCTIONS[toolset] },
  )
  registerTools(server, await loadTools(toolset), context)
  return server
}
