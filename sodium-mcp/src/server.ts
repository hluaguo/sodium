import { readFileSync } from "node:fs"
import { McpServer } from "@modelcontextprotocol/server"
import { Session } from "./browser/session.ts"
import { RegistryClient } from "./registry/client.ts"
import { registerTools, type ToolContext } from "./tools/define.ts"
import { tools } from "./tools/index.ts"

const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string }

const INSTRUCTIONS =
  "Start with sodium_open to discover browser tools and any ui-sdk bridge. Use sodium_inspect for a screenshot and layout audit, optionally across viewports. " +
  "Query by role/name. When the bridge offers actions, you can prepare state with sodium_act, then record physical inputs with sodium_capture " +
  "and compare named iterations. Test error and offline states with sodium_network, read storage, URL or " +
  "clipboard with sodium_evaluate, and reload with storage kept via sodium_open fresh=false. " +
  "sodium_components finds UI by layer and dependency, reads source and examples, composes responsive pages and project links, and checks a page's bridge against the registry. " +
  "Responses include `console` when the page logged errors since the previous call."

export function createContext(): ToolContext {
  return { session: new Session(), registry: new RegistryClient() }
}

export function createServer(context: ToolContext) {
  const server = new McpServer(
    { name: "sodium-mcp", title: "Sodium MCP", version },
    { capabilities: { tools: {} }, instructions: INSTRUCTIONS },
  )
  registerTools(server, tools, context)
  return server
}
