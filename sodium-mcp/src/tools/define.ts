/**
 * The tool contract. Each tool declares its schema and annotations and returns a JSON value,
 * optionally with one JPEG. The wrapper serializes calls (they share one page, pointer and focus),
 * turns thrown errors into `{"error": ...}` results, and appends new console errors from the page.
 */
import type { McpServer } from "@modelcontextprotocol/server"
import type { z } from "zod"
import type { Session } from "../browser/session.ts"
import type { RegistryClient } from "../registry/client.ts"
import { conciseError, ToolError } from "../util/errors.ts"
import { isRecord } from "../util/json.ts"
import { Mutex } from "../util/time.ts"

export type ToolContext = { session: Session; registry: RegistryClient }

export type ToolOutput = { value: unknown; image?: Buffer; failed?: boolean }

type Annotations = {
  readOnlyHint: boolean
  destructiveHint?: boolean
  idempotentHint?: boolean
  openWorldHint: boolean
}

export type Tool<Input extends z.ZodObject = z.ZodObject> = {
  name: string
  title: string
  description: string
  input: Input
  annotations: Annotations
  run(args: z.output<Input>, context: ToolContext): Promise<ToolOutput>
}

export function defineTool<Input extends z.ZodObject>(tool: Tool<Input>): Tool<Input> {
  return tool
}

export function errorOutput(error: unknown): ToolOutput {
  if (error instanceof ToolError) return { value: { error: error.message, ...error.details }, failed: true }
  return { value: { error: conciseError(error) }, failed: true }
}

export function registerTools(server: McpServer, tools: Tool<any>[], context: ToolContext) {
  const lock = new Mutex()
  for (const tool of tools) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.input,
        annotations: { title: tool.title, ...tool.annotations },
      },
      async (args: unknown) => {
        const output = await lock.run(async () => {
          let result: ToolOutput
          try {
            result = await tool.run(args as never, context)
          } catch (error) {
            result = errorOutput(error)
          }
          const consoleReport = context.session.console.take()
          if (consoleReport && isRecord(result.value)) result.value = { ...result.value, console: consoleReport }
          return result
        })
        const content: ({ type: "text"; text: string } | { type: "image"; data: string; mimeType: string })[] = [
          { type: "text", text: JSON.stringify(output.value ?? null) },
        ]
        if (output.image) content.push({ type: "image", data: output.image.toString("base64"), mimeType: "image/jpeg" })
        return { content, isError: output.failed ?? false }
      },
    )
  }
}
