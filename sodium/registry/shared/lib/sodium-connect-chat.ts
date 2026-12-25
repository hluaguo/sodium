import { applyChatEvent, awaitingTool, type ChatEvent, type ChatMessage, type ChatRespond } from "./sodium-ai-chat"

export type ConnectedTool = {
  description: string
  parameters: Record<string, unknown>
  approval?: "read" | "write" | "destructive"
  title?: string
  detail?: (input: Record<string, unknown>) => string
  run: (input: Record<string, unknown>, signal: AbortSignal) => string | Promise<string>
}
export type ConnectChatOptions = {
  url: string
  headers?: Record<string, string>
  system?: string
  tools?: Record<string, ConnectedTool>
}

type Delta = {
  content?: string | null
  reasoning?: string | null
  reasoning_content?: string | null
  tool_calls?: { index?: number; id?: string; function?: { name?: string; arguments?: string } }[]
}
type Chunk = {
  error?: { message?: string } | string
  choices?: { delta?: Delta; message?: Delta; finish_reason?: string | null }[]
}

const chunkError = ({ error }: Chunk) =>
  error ? new Error((typeof error === "string" ? error : error.message) || "The model returned an error.") : undefined

function wire(message: ChatMessage): unknown[] {
  if (message.role === "user") {
    const text = message.parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n")
    if (!message.files?.length) return [{ role: "user", content: text }]
    const files = message.files.map((file) =>
      file.url
        ? { type: "image_url", image_url: { url: file.url } }
        : { type: "text", text: `${file.name}:\n${file.text ?? ""}` },
    )
    return [{ role: "user", content: [...files, { type: "text", text }] }]
  }
  const sent: unknown[] = []
  let content = ""
  let calls: unknown[] = []
  let results: unknown[] = []
  const flush = () => {
    if (content || calls.length)
      sent.push({ role: "assistant", content: content || null, ...(calls.length && { tool_calls: calls }) }, ...results)
    content = ""
    calls = []
    results = []
  }
  for (const part of message.parts) {
    if (part.type === "text") {
      if (calls.length) flush()
      content += part.text
    } else if (part.type === "tool") {
      const { id, name, input, output, status } = part.tool
      calls.push({ id, type: "function", function: { name, arguments: input || "{}" } })
      results.push({
        role: "tool",
        tool_call_id: id,
        content: status === "denied" ? "The person declined this action." : (output ?? "No result."),
      })
    }
  }
  flush()
  return sent
}

async function* chunks(response: Response): AsyncGenerator<Chunk> {
  if (!response.headers.get("content-type")?.includes("event-stream")) {
    yield (await response.json()) as Chunk
    return
  }
  const reader = response.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let finished = false
  try {
    for (;;) {
      const { done, value } = await reader.read()
      buffer += done ? decoder.decode() + "\n" : decoder.decode(value, { stream: true })
      const lines = buffer.split(/\r?\n/)
      buffer = lines.pop() ?? ""
      for (const line of lines) {
        if (!line.startsWith("data:")) continue
        const data = line.slice(5).trim()
        if (data === "[DONE]") return
        const chunk = JSON.parse(data) as Chunk
        if (chunk.choices?.some((choice) => choice.finish_reason)) finished = true
        yield chunk
      }
      if (done) break
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
  if (!finished) throw new Error("The connection closed before the answer finished.")
}

export function connectChat({ url, headers, system, tools = {} }: ConnectChatOptions): ChatRespond {
  const definitions = Object.entries(tools).map(([name, { description, parameters }]) => ({
    type: "function",
    function: { name, description, parameters },
  }))

  return async function* respond({ messages, reply, model, signal }) {
    let answer = reply
    const apply = (event: ChatEvent) => {
      answer = applyChatEvent(answer, event)
      return event
    }
    for (;;) {
      for (const part of answer.parts) {
        if (part.type !== "tool" || part.tool.status !== "running") continue
        const { id, name, input } = part.tool
        try {
          const run = tools[name]?.run
          if (!run) throw new Error(`There is no tool called ${name}.`)
          const output = await run(JSON.parse(input || "{}") as Record<string, unknown>, signal)
          yield apply({ type: "tool", tool: { id, status: "complete", output } })
        } catch (cause) {
          if (signal.aborted) return
          yield apply({ type: "tool", tool: { id, status: "error", output: String(cause) } })
        }
      }
      if (awaitingTool(answer)) return

      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", ...headers },
        body: JSON.stringify({
          model,
          stream: true,
          messages: [...(system ? [{ role: "system", content: system }] : []), ...[...messages, answer].flatMap(wire)],
          ...(definitions.length && { tools: definitions }),
        }),
        signal,
      })
      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        throw chunkError(body as Chunk) ?? new Error(`The server answered with an error (${response.status}).`)
      }
      const calls: { id: string; name: string; input: string }[] = []
      for await (const chunk of chunks(response)) {
        const error = chunkError(chunk)
        if (error) throw error
        const choice = chunk.choices?.[0]
        const delta = choice?.delta ?? choice?.message
        const reasoning = delta?.reasoning_content ?? delta?.reasoning
        if (reasoning) yield apply({ type: "reasoning", text: reasoning })
        if (delta?.content) yield apply({ type: "text", text: delta.content })
        for (const [position, call] of (delta?.tool_calls ?? []).entries()) {
          const known = (calls[call.index ?? position] ??= { id: "", name: "", input: "" })
          known.id ||= call.id ?? ""
          known.name += call.function?.name ?? ""
          known.input += call.function?.arguments ?? ""
        }
      }
      if (!calls.length) return
      for (const { id, name, input } of calls) {
        const tool = tools[name]
        let detail: string | undefined
        try {
          detail = tool?.detail?.(JSON.parse(input || "{}") as Record<string, unknown>)
        } catch {
          detail = input
        }
        yield apply({
          type: "tool",
          tool: {
            id: id || `${name}-${answer.parts.length}`,
            name,
            input,
            detail,
            title: tool?.title,
            approval: tool?.approval,
            status: tool?.approval ? "awaiting" : "running",
          },
        })
      }
    }
  }
}
