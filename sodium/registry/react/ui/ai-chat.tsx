"use client"
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react"
import {
  aiChatIcons,
  chatPath,
  chatThreadStatus,
  createAiChat,
  groupChatThreads,
  messageText,
  threadGlyphs,
  type AiChatProps,
  type AiChatStore,
  type ChatEntry,
  type ChatFile,
  type ChatPart,
  type ChatState,
  type ChatThread,
} from "@/lib/sodium-ai-chat"
import { chatWords, parseChatMarkdown, type ChatBlock, type ChatInline } from "@/lib/sodium-chat-markdown"
import { flipKeyed } from "@/lib/sodium-flip"
import { ApprovalRequest } from "./approval-request"
import { Button } from "./button"
import { Citation } from "./citation"
import { CodeBlock } from "./code-block"
import { Conversation } from "./conversation"
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "./drawer"
import { Input } from "./input"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu"
import { BranchPicker, Message, MessageAction, MessageCopy } from "./message"
import { ModelSelector } from "./model-selector"
import { PromptComposer } from "./prompt-composer"
import { Reasoning } from "./reasoning"
import { StatusGlyph } from "./status-glyph"
import { Suggestions } from "./suggestions"
import { Textarea } from "./textarea"
import { ThinkingIndicator } from "./thinking-indicator"
import { ToolCall } from "./tool-call"
import "./ai-chat.css"

export type {
  AiChatProps,
  ChatEvent,
  ChatFile,
  ChatMessage,
  ChatModel,
  ChatRequest,
  ChatRespond,
  ChatThread,
} from "@/lib/sodium-ai-chat"

function Icon(props: { name: keyof typeof aiChatIcons }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={aiChatIcons[props.name]} />
    </svg>
  )
}

function Words({ text, live }: { text: string; live: boolean }) {
  if (!live) return text
  return chatWords(text).map((word, index) => (
    <span key={index} data-sd-ai-word="">
      {word}
    </span>
  ))
}

function Inline({ items, live }: { items: ChatInline[]; live: boolean }) {
  return items.map(({ kind, text, href }, index) => {
    if (kind === "strong")
      return (
        <strong key={index}>
          <Words text={text} live={live} />
        </strong>
      )
    if (kind === "em") return <em key={index}>{text}</em>
    if (kind === "code") return <code key={index}>{text}</code>
    if (kind === "link")
      return (
        <a key={index} href={href} target="_blank" rel="noreferrer">
          {text}
        </a>
      )
    return <Words key={index} text={text} live={live} />
  })
}

function Block({ block, live }: { block: ChatBlock; live: boolean }) {
  switch (block.kind) {
    case "paragraph":
      return (
        <p>
          <Inline items={block.inline} live={live} />
        </p>
      )
    case "heading":
      return (
        <p role="heading" aria-level={Math.min(6, block.level + 2)}>
          <Inline items={block.inline} live={live} />
        </p>
      )
    case "quote":
      return (
        <blockquote>
          <Inline items={block.inline} live={live} />
        </blockquote>
      )
    case "code":
      return <CodeBlock code={block.code} language={block.language || undefined} />
    case "list": {
      const List = block.ordered ? "ol" : "ul"
      return (
        <List {...(block.ordered && { start: block.start })}>
          {block.items.map((item, index) => (
            <li key={index} style={{ "--_depth": item.depth } as CSSProperties}>
              <Inline items={item.inline} live={live} />
            </li>
          ))}
        </List>
      )
    }
    case "table":
      return (
        <div data-sd-ai-table="" role="region" aria-label="Table" tabIndex={0}>
          <table>
            <thead>
              <tr>
                {block.head.map((cell, index) => (
                  <th key={index} scope="col">
                    <Inline items={cell} live={live} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, column) => (
                    <td key={column}>
                      <Inline items={cell} live={live} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case "rule":
      return <hr />
  }
}

function Prose({ text, live }: { text: string; live: boolean }) {
  const blocks = useMemo(() => parseChatMarkdown(text), [text])
  return (
    <div data-sd-ai-prose="">
      {blocks.map((block, index) => (
        <Block key={index} block={block} live={live} />
      ))}
    </div>
  )
}

function Files({ files }: { files: ChatFile[] }) {
  return (
    <div data-sd-ai-files="">
      {files.map((file) =>
        file.url ? (
          <img key={file.id} src={file.url} alt={file.name} />
        ) : (
          <span key={file.id} data-sd-ai-file="">
            <Icon name="file" />
            <span>{file.name}</span>
            <small>{file.size}</small>
          </span>
        ),
      )}
    </div>
  )
}

function Question({ entry, chat, sent }: { entry: ChatEntry; chat: AiChatStore; sent: boolean }) {
  const { message, versions, version } = entry
  const field = useRef<HTMLTextAreaElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState("")
  const text = messageText(message)
  const open = () => {
    setDraft(text)
    setEditing(true)
    requestAnimationFrame(() => field.current?.focus())
  }
  const close = () => {
    setEditing(false)
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('[aria-label="Edit message"]')?.focus())
  }
  const save = () => {
    if (draft.trim()) chat.edit(message.id, draft.trim())
  }
  return (
    <div ref={root} data-sd-ai-question="" data-fresh={sent ? "" : undefined} data-editing={editing ? "" : undefined}>
      {message.files ? <Files files={message.files} /> : null}
      {editing ? (
        <div
          data-sd-ai-edit=""
          onKeyDown={(event) => {
            if (event.key !== "Escape") return
            event.stopPropagation()
            close()
          }}
        >
          <Textarea
            ref={field}
            aria-label="Edit your message"
            rows={2}
            submitShortcut="enter"
            value={draft}
            onValueChange={(value) => setDraft(value)}
            onSubmit={save}
          />
          <div>
            <Button variant="ghost" size="sm" onClick={close}>
              Cancel
            </Button>
            <Button size="sm" aria-label="Send edited message" disabled={!draft.trim()} onClick={save}>
              Send
            </Button>
          </div>
        </div>
      ) : (
        <Message
          from="user"
          actions={
            <>
              <BranchPicker
                index={version}
                count={versions.length}
                onIndexChange={(index) => chat.choose(message, versions[index - 1])}
              />
              <MessageAction label="Edit message" onClick={open}>
                <Icon name="edit" />
              </MessageAction>
              <MessageCopy text={text} label="Copy message" />
            </>
          }
        >
          {text}
        </Message>
      )}
    </div>
  )
}

function Part({ part, live, decide }: { part: ChatPart; live: boolean; decide: (id: string, ok: boolean) => void }) {
  if (part.type === "text") return <Prose text={part.text} live={live} />
  if (part.type === "reasoning")
    return (
      <Reasoning streaming={live} elapsed={part.elapsed}>
        <Prose text={part.text} live={false} />
      </Reasoning>
    )
  if (part.type === "sources")
    return (
      <div data-sd-ai-sources="">
        <Citation sources={part.sources} />
      </div>
    )
  const { tool } = part
  const title = tool.title ?? tool.name
  return (
    <>
      {tool.approval ? (
        <ApprovalRequest
          title={title}
          detail={tool.detail}
          tier={tool.approval}
          decision={tool.status === "awaiting" ? undefined : tool.status === "denied" ? "denied" : "approved"}
          onDecision={(decision) => decide(tool.id, decision === "approved")}
        />
      ) : null}
      {!tool.approval || tool.status === "error" ? (
        <ToolCall
          name={title}
          detail={tool.approval ? undefined : tool.detail}
          status={tool.status}
          duration={tool.duration}
          output={tool.output}
        />
      ) : null}
    </>
  )
}

function Answer({ entry, chat }: { entry: ChatEntry; chat: AiChatStore }) {
  const { message, versions, version } = entry
  const live = message.status === "streaming"
  const last = message.parts.at(-1)
  const text = messageText(message)
  return (
    <div data-sd-ai-answer="" data-status={message.status} aria-busy={live ? "true" : undefined}>
      <Message
        from="assistant"
        actions={
          live || message.status === "awaiting" ? undefined : (
            <>
              {text ? <MessageCopy text={text} label="Copy answer" /> : null}
              {message.status === "error" ? null : (
                <MessageAction label="Try again" onClick={() => chat.retry(message.id)}>
                  <Icon name="retry" />
                </MessageAction>
              )}
              <BranchPicker
                index={version}
                count={versions.length}
                onIndexChange={(index) => chat.choose(message, versions[index - 1])}
              />
            </>
          )
        }
      >
        <div data-sd-ai-parts="">
          {message.parts.map((part, index) => (
            <Part
              key={index}
              part={part}
              live={live && part === last}
              decide={(id, ok) => chat.decide(message.id, id, ok)}
            />
          ))}
          {live && last?.type !== "text" && last?.type !== "reasoning" ? <ThinkingIndicator /> : null}
          {message.status === "stopped" ? <p data-sd-ai-note="">You stopped this answer.</p> : null}
          {message.status === "error" ? (
            <div data-sd-ai-error="" role="alert">
              <StatusGlyph status="error" />
              <p>{message.error}</p>
              <Button variant="outline" size="sm" onClick={() => chat.retry(message.id)}>
                Retry
              </Button>
            </div>
          ) : null}
        </div>
      </Message>
    </div>
  )
}

type RowProps = { thread: ChatThread; active: boolean; chat: AiChatStore; onOpen: () => void }

function ThreadRow({ thread, active, chat, onOpen }: RowProps) {
  const row = useRef<HTMLLIElement>(null)
  const draft = useRef<string | undefined>(undefined)
  const [value, setValue] = useState<string>()
  const status = chatThreadStatus(thread)
  const write = (next?: string) => {
    draft.current = next
    setValue(next)
  }
  const rename = () => {
    write(thread.title)
    requestAnimationFrame(() => row.current?.querySelector("input")?.select())
  }
  const finish = (save: boolean) => {
    if (draft.current === undefined) return
    const title = draft.current.trim()
    write()
    if (save && title) chat.rename(thread.id, title)
  }
  return (
    <li ref={row} data-sd-ai-thread="" data-active={active ? "" : undefined}>
      {value === undefined ? (
        <>
          <Button
            variant="ghost"
            aria-current={active ? "page" : undefined}
            onClick={() => {
              chat.select(thread.id)
              onOpen()
            }}
          >
            <span>{thread.title}</span>
            {status ? (
              <>
                <StatusGlyph status={threadGlyphs[status].status} />
                <span data-sd-ai-readable="">{threadGlyphs[status].label}</span>
              </>
            ) : null}
          </Button>
          <Menu>
            <MenuTrigger variant="ghost" size="icon" aria-label={`Options for ${thread.title}`}>
              <Icon name="more" />
            </MenuTrigger>
            <MenuContent align="end">
              <MenuItem onClick={rename}>Rename</MenuItem>
              <MenuItem data-destructive="" onClick={() => chat.remove(thread.id)}>
                Delete
              </MenuItem>
            </MenuContent>
          </Menu>
        </>
      ) : (
        <Input
          aria-label={`Rename ${thread.title}`}
          value={value}
          onValueChange={(next) => write(next)}
          onBlur={() => finish(true)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" && event.key !== "Escape") return
            event.preventDefault()
            event.stopPropagation()
            finish(event.key === "Enter")
            requestAnimationFrame(() => row.current?.querySelector("button")?.focus())
          }}
        />
      )}
    </li>
  )
}

type ThreadsProps = { state: ChatState; chat: AiChatStore; onOpen: () => void; onNew: () => void }

function Threads({ state, chat, onOpen, onNew }: ThreadsProps) {
  const [query, setQuery] = useState("")
  const groups = useMemo(() => groupChatThreads(state.threads, query), [state.threads, query])
  return (
    <div data-sd-ai-threads="">
      <Button variant="outline" onClick={onNew}>
        <Icon name="compose" />
        New chat
      </Button>
      <div data-sd-ai-search="">
        <Icon name="search" />
        <Input
          type="search"
          aria-label="Search chats"
          placeholder="Search"
          value={query}
          onValueChange={(value) => setQuery(value)}
        />
      </div>
      <div data-sd-ai-list="">
        {groups.map((group) => (
          <section key={group.label} aria-label={group.label}>
            <span aria-hidden="true">{group.label}</span>
            <ul>
              {group.threads.map((thread) => (
                <ThreadRow
                  key={thread.id}
                  thread={thread}
                  active={thread.id === state.active}
                  chat={chat}
                  onOpen={onOpen}
                />
              ))}
            </ul>
          </section>
        ))}
        {groups.length ? null : <p>{query ? "No chats match." : "Your chats will appear here."}</p>}
      </div>
      {state.removed ? (
        <div data-sd-ai-removed="" role="status">
          <span>Deleted “{state.removed.thread.title}”</span>
          <Button variant="ghost" size="sm" aria-label="Undo delete" onClick={() => chat.restore()}>
            Undo
          </Button>
        </div>
      ) : null}
    </div>
  )
}

export function AiChat(props: AiChatProps) {
  const latest = useRef(props)
  const [chat] = useState(() => createAiChat(() => latest.current, props))
  const state = useSyncExternalStore(chat.subscribe, chat.get, chat.get)
  const [drawer, setDrawer] = useState(false)
  const [dropping, setDropping] = useState(false)
  const main = useRef<HTMLElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    latest.current = props
  })
  useEffect(() => () => chat.destroy(), [chat])
  const thread = state.threads.find((item) => item.id === state.active)
  const path = useMemo(() => chatPath(thread), [thread])
  const running = path.at(-1)?.message.status === "streaming"
  const settle = (mutate: () => void) =>
    flipKeyed(main.current, "[data-sd-ai-dock]", "data-sd-ai-dock", () => {
      mutate()
      return true
    })
  const begin = () => {
    settle(() => chat.select())
    setDrawer(false)
    requestAnimationFrame(() => main.current?.querySelector<HTMLElement>("[data-sd-composer-box] textarea")?.focus())
  }
  const send = (text: string) => {
    if (thread) chat.send(text)
    else settle(() => chat.send(text))
  }
  useLayoutEffect(() => {
    if (!state.sent) return
    const viewport = main.current?.querySelector<HTMLElement>("[data-sd-conversation-viewport]")
    if (viewport) viewport.scrollTop = viewport.scrollHeight
  }, [state.sent])
  const close = useCallback(() => setDrawer(false), [])
  const list = <Threads state={state} chat={chat} onOpen={close} onNew={begin} />
  const Heading = `h${props.headingLevel ?? 1}` as const

  return (
    <div data-slot="ai-chat">
      <aside aria-label="Chats">{list}</aside>
      <section
        aria-label="Chat"
        data-sd-ai-main=""
        ref={main}
        data-empty={thread ? undefined : ""}
        onPaste={(event) => {
          const { files } = event.clipboardData
          if (!files.length) return
          event.preventDefault()
          void chat.attach(files)
        }}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return
          event.preventDefault()
          setDropping(true)
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropping(false)
        }}
        onDrop={(event) => {
          setDropping(false)
          if (!event.dataTransfer.files.length) return
          event.preventDefault()
          void chat.attach(event.dataTransfer.files)
        }}
      >
        <header>
          <Drawer open={drawer} onOpenChange={(open) => setDrawer(open)} side="left">
            <DrawerTrigger variant="ghost" size="icon" aria-label="Open chats">
              <Icon name="menu" />
            </DrawerTrigger>
            <DrawerContent data-sd-ai-drawer="">
              <DrawerTitle>Chats</DrawerTitle>
              {list}
            </DrawerContent>
          </Drawer>
          <Heading data-slot="ai-chat-title">{thread?.title ?? "New chat"}</Heading>
          <Button variant="ghost" size="icon" aria-label="Start a new chat" onClick={begin}>
            <Icon name="compose" />
          </Button>
        </header>
        {thread ? (
          <Conversation key={thread.id} label="Messages">
            {path.map((entry) =>
              entry.message.role === "user" ? (
                <Question key={entry.message.id} entry={entry} chat={chat} sent={entry.message.id === state.sent} />
              ) : (
                <Answer key={entry.message.id} entry={entry} chat={chat} />
              ),
            )}
          </Conversation>
        ) : (
          <p data-sd-ai-greeting="">{props.greeting ?? "What do you want to know?"}</p>
        )}
        <div data-sd-ai-dock="composer">
          {state.notice ? (
            <p data-sd-ai-note="" role="alert">
              {state.notice}
            </p>
          ) : null}
          <PromptComposer
            placeholder={props.placeholder ?? "Ask anything"}
            running={running}
            attachments={state.files}
            onRemoveAttachment={chat.detach}
            queue={state.queue[state.active ?? ""]}
            onRemoveQueued={chat.unqueue}
            onSubmit={send}
            onStop={chat.stop}
          >
            <Button variant="ghost" size="icon" aria-label="Attach files" onClick={() => picker.current?.click()}>
              <Icon name="attach" />
            </Button>
            <input
              ref={picker}
              type="file"
              multiple
              hidden
              onChange={(event) => {
                const { files } = event.currentTarget
                if (files) void chat.attach([...files])
                event.currentTarget.value = ""
              }}
            />
            <ModelSelector
              models={props.models}
              value={state.model}
              onValueChange={(value) => value && chat.setModel(value)}
            />
          </PromptComposer>
        </div>
        {!thread && props.suggestions?.length ? <Suggestions items={props.suggestions} onSelect={send} /> : null}
        {dropping ? (
          <div data-sd-ai-drop="" aria-hidden="true">
            Drop to attach
          </div>
        ) : null}
      </section>
    </div>
  )
}
