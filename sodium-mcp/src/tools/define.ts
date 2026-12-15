import type { McpServer } from "@modelcontextprotocol/server"
import { z } from "zod"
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

export type Tool<Input extends z.ZodObject = z.ZodObject, Args = z.output<Input>> = {
  name: string
  title: string
  description: string
  input: Input
  parse?: (args: unknown) => Args
  annotations: Annotations
  run(args: Args, context: ToolContext): Promise<ToolOutput>
}

export function defineTool<Input extends z.ZodObject, Args = z.output<Input>>(
  tool: Tool<Input, Args>,
): Tool<Input, Args> {
  return tool
}

function inputSchema({ input, parse }: Tool<z.ZodObject, unknown>) {
  const schema = z.toJSONSchema(input, {
    io: "input",
    override({ jsonSchema }) {
      if (jsonSchema.minimum === Number.MIN_SAFE_INTEGER) delete jsonSchema.minimum
      if (jsonSchema.maximum === Number.MAX_SAFE_INTEGER) delete jsonSchema.maximum
    },
  })
  delete schema.$schema
  const standard = (parse ? z.unknown() : input)["~standard"]
  return { "~standard": { ...standard, jsonSchema: { ...standard.jsonSchema, input: () => schema } } }
}

export function errorOutput(error: unknown): ToolOutput {
  if (error instanceof z.ZodError) {
    const issue = error.issues[0]
    const field = issue.code === "invalid_union" ? issue.errors.flat().find((item) => item.path.length) : undefined
    const path = [...issue.path, ...(field?.path ?? [])].join(".")
    error = new ToolError(`${path || "Input"}: ${field?.message ?? issue.message}`)
  }
  if (error instanceof ToolError) return { value: { error: error.message, ...error.details }, failed: true }
  return { value: { error: conciseError(error) }, failed: true }
}

export function registerTools(server: McpServer, tools: Tool<z.ZodObject, unknown>[], context: ToolContext) {
  const lock = new Mutex()
  for (const tool of tools) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: inputSchema(tool),
        annotations: { title: tool.title, ...tool.annotations },
      },
      async (args: unknown) => {
        const output = await lock.run(async () => {
          let result: ToolOutput
          try {
            result = await tool.run(tool.parse ? tool.parse(args) : args, context)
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
