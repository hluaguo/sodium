export type ChatFile = { id: string; name: string; type: string; size?: string; url?: string; text?: string }
export type ChatSource = { title: string; url: string; description?: string }
export type ChatTool = {
  id: string
  name: string
  title?: string
  detail?: string
  input?: string
  output?: string
  duration?: string
  approval?: "read" | "write" | "destructive"
  status: "awaiting" | "running" | "complete" | "error" | "denied"
}
export type ChatPart =
  | { type: "text"; text: string }
  | { type: "reasoning"; text: string; elapsed?: number }
  | { type: "tool"; tool: ChatTool }
  | { type: "sources"; sources: ChatSource[] }
export type ChatStatus = "streaming" | "awaiting" | "done" | "stopped" | "error"
export type ChatMessage = {
  id: string
  parent: string | null
  role: "user" | "assistant"
  parts: ChatPart[]
  files?: ChatFile[]
  model?: string
  status: ChatStatus
  error?: string
}
export type ChatThread = {
  id: string
  title: string
  updated: number
  messages: ChatMessage[]
  chosen?: Record<string, string>
}
export type ChatModel = { value: string; label: string; description: string; mark?: string; disabled?: boolean }

export type ChatEvent =
  | { type: "text"; text: string }
  | { type: "reasoning"; text: string }
  | { type: "tool"; tool: Partial<ChatTool> & { id: string } }
  | { type: "sources"; sources: ChatSource[] }
  | { type: "title"; title: string }

export type ChatRequest = {
  messages: ChatMessage[]
  reply: ChatMessage
  model: string
  signal: AbortSignal
}
export type ChatRespond = (request: ChatRequest) => AsyncIterable<ChatEvent>

export type AiChatProps = {
  respond: ChatRespond
  models: ChatModel[]
  defaultThreads?: ChatThread[]
  defaultThread?: string
  defaultModel?: string
  greeting?: string
  suggestions?: string[]
  placeholder?: string
  headingLevel?: 1 | 2 | 3
  onThreadsChange?: (threads: ChatThread[]) => void
}

export type ChatQueued = { id: string; text: string; files: ChatFile[] }
export type ChatState = {
  threads: ChatThread[]
  active?: string
  model: string
  files: ChatFile[]
  queue: Record<string, ChatQueued[]>
  removed?: { thread: ChatThread; index: number }
  notice?: string
  sent?: string
}

let count = 0
const createId = () => `${Date.now().toString(36)}-${(++count).toString(36)}`
const rootKey = "root"

export const messageText = (message: ChatMessage) =>
  message.parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n")

export type ChatEntry = { message: ChatMessage; versions: string[]; version: number }

export function chatPath(thread: ChatThread | undefined): ChatEntry[] {
  const path: ChatEntry[] = []
  let parent: string | null = null
  while (thread) {
    const versions = thread.messages.filter((message) => message.parent === parent)
    if (!versions.length) break
    const chosen: string | undefined = thread.chosen?.[parent ?? rootKey]
    const message: ChatMessage = versions.find(({ id }) => id === chosen) ?? versions[versions.length - 1]
    path.push({ message, versions: versions.map(({ id }) => id), version: versions.indexOf(message) + 1 })
    parent = message.id
  }
  return path
}

export function applyChatEvent(message: ChatMessage, event: ChatEvent): ChatMessage {
  if (event.type === "title") return message
  const parts = [...message.parts]
  const last = parts[parts.length - 1]
  if (event.type === "text" || event.type === "reasoning") {
    if (!event.text) return message
    if (last?.type === event.type) parts[parts.length - 1] = { ...last, text: last.text + event.text }
    else parts.push({ type: event.type, text: event.text })
  } else if (event.type === "sources") {
    parts.push(event)
  } else {
    const index = parts.findIndex((part) => part.type === "tool" && part.tool.id === event.tool.id)
    const known = parts[index]
    const base: ChatTool = known?.type === "tool" ? known.tool : { id: event.tool.id, name: "tool", status: "running" }
    const part: ChatPart = { type: "tool", tool: { ...base, ...event.tool } }
    if (index < 0) parts.push(part)
    else parts[index] = part
  }
  return { ...message, parts }
}

const settleTools = (message: ChatMessage, from: ChatTool["status"], to: ChatTool["status"]): ChatMessage => ({
  ...message,
  parts: message.parts.map((part) =>
    part.type === "tool" && part.tool.status === from ? { ...part, tool: { ...part.tool, status: to } } : part,
  ),
})

const interrupted = (message: ChatMessage): ChatMessage =>
  message.status === "streaming" ? { ...settleTools(message, "running", "error"), status: "stopped" } : message

export const awaitingTool = (message: ChatMessage) =>
  message.parts.some((part) => part.type === "tool" && part.tool.status === "awaiting")

export function chatThreadStatus(thread: ChatThread) {
  const status = chatPath(thread).at(-1)?.message.status
  return status === "streaming" || status === "awaiting" || status === "error" ? status : undefined
}

export const threadGlyphs = {
  streaming: { status: "running", label: "Answering" },
  awaiting: { status: "waiting", label: "Needs your approval" },
  error: { status: "error", label: "Failed" },
} as const

const dayStart = (time: number) => new Date(time).setHours(0, 0, 0, 0)

export function groupChatThreads(threads: readonly ChatThread[], query = "", now = Date.now()) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const today = dayStart(now)
  const yesterday = dayStart(today - 1)
  const week = dayStart(today - 6 * 86400000)
  const groups = new Map<string, ChatThread[]>()
  for (const thread of threads.toSorted((a, b) => b.updated - a.updated)) {
    const text = [thread.title, ...thread.messages.map(messageText)].join(" ").toLowerCase()
    if (!words.every((word) => text.includes(word))) continue
    const { updated } = thread
    const label =
      updated >= today ? "Today" : updated >= yesterday ? "Yesterday" : updated >= week ? "Previous 7 days" : "Older"
    groups.set(label, [...(groups.get(label) ?? []), thread])
  }
  return [...groups].map(([label, threads]) => ({ label, threads }))
}

const readable = /^text\/|json|xml|csv|javascript|typescript|yaml|markdown/
const readableName =
  /\.(?:txt|md|csv|tsv|json|ya?ml|toml|xml|html|css|[cm]?[jt]sx?|py|rb|go|rs|java|c|h|cpp|sh|sql|log)$/i
const fileLimit = 5 * 1024 * 1024
const fileSize = (bytes: number) =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 * 1024
      ? `${Math.round(bytes / 1024)} KB`
      : `${(bytes / 1024 / 1024).toFixed(1)} MB`

const readUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error ?? new Error("The file could not be read."))
    reader.readAsDataURL(file)
  })

async function readChatFile(file: File): Promise<ChatFile> {
  const image = file.type.startsWith("image/")
  if (!image && !readable.test(file.type) && !readableName.test(file.name))
    throw new Error(`${file.name} can't be read here. Attach an image or a text file.`)
  if (file.size > fileLimit) throw new Error(`${file.name} is ${fileSize(file.size)}. The limit is 5 MB.`)
  const base = { id: createId(), name: file.name, type: file.type || "text/plain", size: fileSize(file.size) }
  return image ? { ...base, url: await readUrl(file) } : { ...base, text: await file.text() }
}

export function createAiChat(
  options: () => Pick<AiChatProps, "respond" | "onThreadsChange">,
  initial: Pick<AiChatProps, "models" | "defaultThreads" | "defaultThread" | "defaultModel">,
) {
  const runs = new Map<string, { controller: AbortController; message: string }>()
  const listeners = new Set<() => void>()
  let state: ChatState = {
    threads: (initial.defaultThreads ?? []).map((thread) => ({
      ...thread,
      messages: thread.messages.map(interrupted),
    })),
    active: initial.defaultThread,
    model: initial.defaultModel ?? initial.models[0]?.value ?? "",
    files: [],
    queue: {},
  }

  const update = (next: Partial<ChatState>) => {
    const threads = state.threads
    state = { ...state, ...next }
    for (const listener of listeners) listener()
    if (threads !== state.threads) options().onThreadsChange?.(state.threads)
  }
  const thread = (id = state.active) => state.threads.find((item) => item.id === id)
  const change = (id: string, edit: (thread: ChatThread) => ChatThread, extra?: Partial<ChatState>) =>
    update({ threads: state.threads.map((item) => (item.id === id ? edit(item) : item)), ...extra })
  const changeMessage = (threadId: string, id: string, edit: (message: ChatMessage) => ChatMessage) =>
    change(threadId, (item) => ({
      ...item,
      messages: item.messages.map((message) => (message.id === id ? edit(message) : message)),
    }))
  const append = (threadId: string, message: ChatMessage, extra?: Partial<ChatState>) =>
    change(
      threadId,
      (item) => ({
        ...item,
        updated: Date.now(),
        messages: [...item.messages, message],
        chosen: { ...item.chosen, [message.parent ?? rootKey]: message.id },
      }),
      extra,
    )

  const run = async (threadId: string, id: string) => {
    const owner = thread(threadId)
    const reply = owner?.messages.find((message) => message.id === id)
    if (!owner || !reply) return
    const byId = new Map(owner.messages.map((message) => [message.id, message]))
    const messages: ChatMessage[] = []
    for (let parent = reply.parent; parent;) {
      const message = byId.get(parent)
      if (!message) break
      messages.unshift(message)
      parent = message.parent
    }
    const controller = new AbortController()
    const { signal } = controller
    const live = () => runs.get(threadId)?.controller === controller
    const started = Date.now()
    runs.set(threadId, { controller, message: id })
    changeMessage(threadId, id, (message) => ({ ...message, status: "streaming", error: undefined }))
    let error: string | undefined
    try {
      const events = options().respond({ messages, reply, model: reply.model ?? state.model, signal })
      for await (const event of events) {
        if (!live()) return
        if (event.type === "title") change(threadId, (item) => ({ ...item, title: event.title }))
        else
          changeMessage(threadId, id, (message) => {
            const last = message.parts.at(-1)
            const thought = last?.type === "reasoning" && last.elapsed === undefined && event.type !== "reasoning"
            const elapsed = Math.max(1, Math.round((Date.now() - started) / 1000))
            return applyChatEvent(
              thought ? { ...message, parts: [...message.parts.slice(0, -1), { ...last, elapsed }] } : message,
              event,
            )
          })
      }
    } catch (cause) {
      error = cause instanceof Error && cause.message ? cause.message : "Something went wrong."
    }
    if (!live()) return
    runs.delete(threadId)
    changeMessage(threadId, id, (message) =>
      error === undefined
        ? { ...message, status: awaitingTool(message) ? "awaiting" : "done" }
        : { ...settleTools(message, "running", "error"), status: "error", error },
    )
    if (error === undefined) next(threadId)
  }

  const answer = (threadId: string, parent: string) => {
    const message: ChatMessage = {
      id: createId(),
      parent,
      role: "assistant",
      parts: [],
      model: state.model,
      status: "streaming",
    }
    append(threadId, message)
    void run(threadId, message.id)
  }

  const next = (threadId: string) => {
    const last = chatPath(thread(threadId)).at(-1)?.message
    const [queued, ...rest] = state.queue[threadId] ?? []
    if (!queued || last?.status === "awaiting") return
    update({ queue: { ...state.queue, [threadId]: rest } })
    ask(threadId, queued.text, queued.files, last?.id ?? null)
  }

  const ask = (threadId: string, text: string, files: ChatFile[], parent: string | null) => {
    const message: ChatMessage = {
      id: createId(),
      parent,
      role: "user",
      parts: [{ type: "text", text }],
      files: files.length ? files : undefined,
      status: "done",
    }
    append(threadId, message, { sent: message.id })
    answer(threadId, message.id)
  }

  const halt = (threadId: string) => {
    const current = runs.get(threadId)
    if (!current) return
    runs.delete(threadId)
    current.controller.abort()
    changeMessage(threadId, current.message, interrupted)
  }

  return {
    get: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    select: (id?: string) => update({ active: id, notice: undefined, sent: undefined }),
    setModel: (model: string) => update({ model }),
    send(text: string) {
      const { files } = state
      let current = thread()
      if (!current) {
        current = { id: createId(), title: text.replace(/\s+/g, " ").slice(0, 60), updated: Date.now(), messages: [] }
        update({ threads: [current, ...state.threads], active: current.id })
      }
      update({ files: [], notice: undefined })
      const { id } = current
      if (runs.has(id)) {
        const queued = [...(state.queue[id] ?? []), { id: createId(), text, files }]
        return update({ queue: { ...state.queue, [id]: queued } })
      }
      const last = chatPath(current).at(-1)?.message
      if (last?.status === "awaiting")
        changeMessage(id, last.id, (message) => ({ ...settleTools(message, "awaiting", "denied"), status: "done" }))
      ask(id, text, files, last?.id ?? null)
    },
    unqueue: (id: string) => {
      const { active } = state
      if (!active) return
      const queue = (state.queue[active] ?? []).filter((item) => item.id !== id)
      update({ queue: { ...state.queue, [active]: queue } })
    },
    edit(id: string, text: string) {
      const owner = thread()
      const message = owner?.messages.find((item) => item.id === id)
      if (!owner || !message) return
      halt(owner.id)
      ask(owner.id, text, message.files ?? [], message.parent)
    },
    retry(id: string) {
      const owner = thread()
      const message = owner?.messages.find((item) => item.id === id)
      if (!owner || !message?.parent) return
      halt(owner.id)
      answer(owner.id, message.parent)
    },
    choose(message: ChatMessage, version: string) {
      const owner = thread()
      if (owner)
        change(owner.id, (item) => ({ ...item, chosen: { ...item.chosen, [message.parent ?? rootKey]: version } }))
    },
    decide(id: string, tool: string, approved: boolean) {
      const owner = thread()
      if (!owner || runs.has(owner.id)) return
      changeMessage(owner.id, id, (message) =>
        applyChatEvent(message, { type: "tool", tool: { id: tool, status: approved ? "running" : "denied" } }),
      )
      const message = thread()?.messages.find((item) => item.id === id)
      if (message && !awaitingTool(message)) void run(owner.id, id)
    },
    stop: () => {
      const id = state.active
      if (!id) return
      halt(id)
      next(id)
    },
    rename: (id: string, title: string) => change(id, (item) => ({ ...item, title })),
    remove(id: string) {
      const index = state.threads.findIndex((item) => item.id === id)
      if (index < 0) return
      halt(id)
      update({
        threads: state.threads.filter((item) => item.id !== id),
        active: state.active === id ? undefined : state.active,
        queue: { ...state.queue, [id]: [] },
        removed: { thread: thread(id)!, index },
      })
    },
    restore() {
      if (!state.removed) return
      const { thread: item, index } = state.removed
      update({ threads: state.threads.toSpliced(index, 0, item), active: item.id, removed: undefined })
    },
    async attach(list: Iterable<File>) {
      const results = await Promise.allSettled([...list].map(readChatFile))
      const failed = results.find((result) => result.status === "rejected")
      update({
        files: [...state.files, ...results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []))],
        notice: failed?.reason instanceof Error ? failed.reason.message : undefined,
      })
    },
    detach: (id: string) => update({ files: state.files.filter((file) => file.id !== id) }),
    destroy() {
      runs.forEach((_, id) => halt(id))
    },
  }
}

export type AiChatStore = ReturnType<typeof createAiChat>

export const aiChatIcons = {
  compose:
    "M8.25 3H4.5A1.5 1.5 0 0 0 3 4.5v7A1.5 1.5 0 0 0 4.5 13h7a1.5 1.5 0 0 0 1.5-1.5V7.75M6.5 9.5l.5-2 5-5 1.5 1.5-5 5Z",
  menu: "M2.5 5h11M2.5 11h7",
  more: "M3.5 8h.01M8 8h.01M12.5 8h.01",
  attach:
    "m12.5 7.25-4.6 4.6a2.75 2.75 0 0 1-3.9-3.9l4.95-4.95a1.75 1.75 0 0 1 2.5 2.5L6.5 10.45a.75.75 0 0 1-1.05-1.05L9.75 5.1",
  edit: "m10.25 3.25 2.5 2.5L6 12.5H3.5V10Zm-1.5 1.5 2.5 2.5",
  retry: "M12.75 8A4.75 4.75 0 1 1 11.2 4.5M12.75 2.75v2.5h-2.5",
  file: "M4 2.5h5l3 3v8H4ZM9 2.5v3h3",
  search: "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm3.25-1.25 3.25 3.25",
}
