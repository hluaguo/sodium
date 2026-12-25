import assert from "node:assert/strict"
import { createServer } from "node:http"
import { once } from "node:events"
import { test } from "node:test"
import type { AddressInfo } from "node:net"
import {
  chatPath,
  createAiChat,
  groupChatThreads,
  messageText,
  type ChatRespond,
  type ChatThread,
} from "../registry/shared/lib/sodium-ai-chat.ts"
import { parseChatMarkdown } from "../registry/shared/lib/sodium-chat-markdown.ts"
import { connectChat } from "../registry/shared/lib/sodium-connect-chat.ts"

const models = [{ value: "small", label: "Small", description: "Fast." }]

function open(respond: ChatRespond, defaultThreads?: ChatThread[]) {
  const chat = createAiChat(() => ({ respond }), {
    models,
    defaultThreads,
    defaultThread: defaultThreads?.[0]?.id,
  })
  const active = () => chat.get().threads.find((thread) => thread.id === chat.get().active)
  const path = () => chatPath(active())
  const until = (status: string) =>
    new Promise<void>((resolve) => {
      const check = () => {
        if (path().at(-1)?.message.status !== status) return
        stop()
        resolve()
      }
      const stop = chat.subscribe(check)
      check()
    })
  const texts = () => path().map(({ message }) => messageText(message))
  return { chat, path, texts, until }
}

const echo: ChatRespond = async function* ({ messages }) {
  await Promise.resolve()
  yield { type: "text", text: `Re: ${messageText(messages.at(-1)!)}` }
}

test("edits and retries keep every version of a conversation", async () => {
  const { chat, path, texts, until } = open(echo)
  chat.send("One")
  await until("done")
  chat.send("Two")
  await until("done")
  assert.deepEqual(texts(), ["One", "Re: One", "Two", "Re: Two"])
  chat.edit(path()[0].message.id, "First")
  await until("done")
  assert.deepEqual(texts(), ["First", "Re: First"])
  assert.equal(path()[0].versions.length, 2)
  chat.choose(path()[0].message, path()[0].versions[0])
  assert.deepEqual(texts(), ["One", "Re: One", "Two", "Re: Two"])
  chat.retry(path()[3].message.id)
  await until("done")
  assert.equal(path()[3].version, 2)
  assert.equal(path()[3].versions.length, 2)
})

test("stopping keeps the text, sends the next queued message and ignores late words", async () => {
  let release = () => {}
  const slow: ChatRespond = async function* ({ messages }) {
    if (messageText(messages.at(-1)!) === "Next") return yield { type: "text", text: "Done" }
    yield { type: "text", text: "Half" }
    await new Promise<void>((resolve) => (release = resolve))
    yield { type: "text", text: " late" }
  }
  const { chat, texts, path, until } = open(slow)
  chat.send("Long")
  await new Promise(setImmediate)
  chat.send("Next")
  assert.equal(Object.values(chat.get().queue)[0].length, 1)
  chat.stop()
  release()
  await until("done")
  await new Promise(setImmediate)
  assert.deepEqual(texts(), ["Long", "Half", "Next", "Done"])
  assert.equal(path()[1].message.status, "stopped")
})

test("a failure keeps the partial answer and can be retried", async () => {
  let fail = true
  const { chat, path, until } = open(async function* () {
    yield { type: "text", text: "Part" }
    await Promise.resolve()
    if (fail) throw new Error("Offline")
  })
  chat.send("Hello")
  await until("error")
  assert.equal(path()[1].message.error, "Offline")
  assert.equal(messageText(path()[1].message), "Part")
  fail = false
  chat.retry(path()[1].message.id)
  await until("done")
  assert.equal(path()[1].versions.length, 2)
})

test("deleting a chat stops it and undo puts it back in place", async () => {
  const { chat } = open(echo, [
    { id: "a", title: "A", updated: 2, messages: [] },
    { id: "b", title: "B", updated: 1, messages: [] },
  ])
  chat.remove("a")
  assert.equal(chat.get().active, undefined)
  chat.restore()
  assert.deepEqual(
    chat.get().threads.map(({ id }) => id),
    ["a", "b"],
  )
  assert.equal(chat.get().active, "a")
})

test("chats group by local day and search their messages", () => {
  const now = new Date(2026, 11, 25, 9).getTime()
  const at = (id: string, updated: Date, text = ""): ChatThread => ({
    id,
    title: id,
    updated: updated.getTime(),
    messages: [{ id, parent: null, role: "user", status: "done", parts: [{ type: "text", text }] }],
  })
  const threads = [
    at("older", new Date(2026, 10, 1)),
    at("yesterday", new Date(2026, 11, 24, 23, 59), "Colander crescents"),
    at("today", new Date(2026, 11, 25, 0, 1)),
    at("week", new Date(2026, 11, 20)),
  ]
  assert.deepEqual(
    groupChatThreads(threads, "", now).map(({ label, threads }) => [label, threads.length]),
    [
      ["Today", 1],
      ["Yesterday", 1],
      ["Previous 7 days", 1],
      ["Older", 1],
    ],
  )
  assert.deepEqual(
    groupChatThreads(threads, "crescents COLANDER", now).map(({ label }) => label),
    ["Yesterday"],
  )
})

test("markdown stays safe and readable while it streams", () => {
  const [unsafe] = parseChatMarkdown("[x](javascript:alert(1)) <img src=x>")
  assert.ok(unsafe.kind === "paragraph" && unsafe.inline.every((item) => item.kind === "text"))
  assert.deepEqual(parseChatMarkdown("A **bold"), [
    {
      kind: "paragraph",
      inline: [
        { kind: "text", text: "A " },
        { kind: "strong", text: "bold" },
      ],
    },
  ])
  assert.deepEqual(parseChatMarkdown("A **"), [{ kind: "paragraph", inline: [{ kind: "text", text: "A " }] }])
  assert.deepEqual(parseChatMarkdown("```ts\nlet a = 1"), [{ kind: "code", language: "ts", code: "let a = 1" }])
  const [table] = parseChatMarkdown("| A | B |\n| --- | --- |\n| 1 |")
  assert.ok(table.kind === "table" && table.rows[0].length === 2)
  const [sum] = parseChatMarkdown("2 * 3 * 4")
  assert.ok(sum.kind === "paragraph" && sum.inline.length === 1)
})

async function serve(replies: string[][]) {
  const bodies: { messages: Record<string, unknown>[] }[] = []
  const server = createServer(async (request, response) => {
    let body = ""
    for await (const chunk of request) body += String(chunk)
    bodies.push(JSON.parse(body))
    const lines = replies.shift()
    if (!lines) {
      response.writeHead(429, { "content-type": "application/json" })
      return response.end('{"error":{"message":"Too many requests."}}')
    }
    response.writeHead(200, { "content-type": "text/event-stream" })
    for (const line of lines) response.write(line)
    response.end()
  }).listen(0, "127.0.0.1")
  await once(server, "listening")
  return { bodies, server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/chat` }
}

const event = (delta: object, finish_reason: string | null = null) =>
  `data: ${JSON.stringify({ choices: [{ delta, finish_reason }] })}\n\n`

test("connectChat streams a real endpoint and waits for approval before running a tool", async (context) => {
  const call = (value: object) => ({ tool_calls: [{ index: 0, ...value }] })
  const split = event({ content: "é, wörld" })
  const { bodies, server, url } = await serve([
    [
      event({ reasoning_content: "Hmm" }),
      split.slice(0, 30),
      split.slice(30),
      event(call({ id: "c1", function: { name: "add", arguments: '{"day"' } })),
      event(call({ function: { arguments: ':"Monday"}' } })),
      event({}, "tool_calls"),
      "data: [DONE]\n\n",
    ],
    [event({ content: "Added." }), event({}, "stop"), "data: [DONE]\n\n"],
  ])
  context.after(() => server.close())
  const ran: unknown[] = []
  const { chat, path, texts, until } = open(
    connectChat({
      url,
      system: "Be brief.",
      tools: {
        add: {
          description: "Adds an event.",
          parameters: { type: "object" },
          approval: "write",
          title: "Add an event",
          detail: ({ day }) => `On ${String(day)}`,
          run: (input) => {
            ran.push(input)
            return "ok"
          },
        },
      },
    }),
  )
  chat.send("Hi")
  await until("awaiting")
  assert.deepEqual(ran, [])
  const waiting = path()[1].message.parts.find((part) => part.type === "tool")
  assert.equal(waiting?.tool.detail, "On Monday")
  chat.decide(path()[1].message.id, "c1", true)
  await until("done")
  assert.deepEqual(ran, [{ day: "Monday" }])
  assert.deepEqual(texts(), ["Hi", "é, wörld\n\nAdded."])
  assert.deepEqual(
    bodies[1].messages.map(({ role }) => role),
    ["system", "user", "assistant", "tool"],
  )
  assert.equal(bodies[1].messages[3].content, "ok")
  chat.send("Again")
  await until("error")
  assert.equal(path().at(-1)?.message.error, "Too many requests.")
})

test("connectChat reports a connection that closes early", async (context) => {
  const { server, url } = await serve([[event({ content: "Hal" })]])
  context.after(() => server.close())
  const { chat, path, until } = open(connectChat({ url }))
  chat.send("Hi")
  await until("error")
  assert.match(path()[1].message.error ?? "", /closed before/)
})
