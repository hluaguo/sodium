import { Dynamic } from "@solidjs/web"
import { createEffect, createMemo, createSignal, For, Match, onSettled, Show, Switch } from "solid-js"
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
  type ChatState,
  type ChatThread,
} from "@/lib/sodium-ai-chat"
import { chatWords, parseChatMarkdown, type ChatInline } from "@/lib/sodium-chat-markdown"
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
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={aiChatIcons[props.name]} />
    </svg>
  )
}

function Words(props: { text: string; live: boolean }) {
  return (
    <Show when={props.live} fallback={props.text}>
      <For each={chatWords(props.text)} keyed={false}>
        {(word) => <span data-sd-ai-word="">{word()}</span>}
      </For>
    </Show>
  )
}

function Inline(props: { items: ChatInline[]; live: boolean }) {
  return (
    <For each={props.items} keyed={false}>
      {(item) => (
        <Switch fallback={<Words text={item().text} live={props.live} />}>
          <Match when={item().kind === "strong"}>
            <strong>
              <Words text={item().text} live={props.live} />
            </strong>
          </Match>
          <Match when={item().kind === "em"}>
            <em>{item().text}</em>
          </Match>
          <Match when={item().kind === "code"}>
            <code>{item().text}</code>
          </Match>
          <Match when={item().kind === "link"}>
            <a href={item().href} target="_blank" rel="noreferrer">
              {item().text}
            </a>
          </Match>
        </Switch>
      )}
    </For>
  )
}

function Prose(props: { text: string; live: boolean }) {
  const blocks = createMemo(() => parseChatMarkdown(props.text))
  return (
    <div data-sd-ai-prose="">
      <For each={blocks()} keyed={false}>
        {(block) => {
          const as = <K extends ReturnType<typeof block>["kind"]>(kind: K) => {
            const value = block()
            return value.kind === kind ? (value as Extract<typeof value, { kind: K }>) : undefined
          }
          return (
            <Switch>
              <Match when={as("paragraph")}>
                {(item) => (
                  <p>
                    <Inline items={item().inline} live={props.live} />
                  </p>
                )}
              </Match>
              <Match when={as("heading")}>
                {(item) => (
                  <p role="heading" aria-level={Math.min(6, item().level + 2)}>
                    <Inline items={item().inline} live={props.live} />
                  </p>
                )}
              </Match>
              <Match when={as("quote")}>
                {(item) => (
                  <blockquote>
                    <Inline items={item().inline} live={props.live} />
                  </blockquote>
                )}
              </Match>
              <Match when={as("code")}>
                {(item) => <CodeBlock code={item().code} language={item().language || undefined} />}
              </Match>
              <Match when={as("list")}>
                {(list) => (
                  <Dynamic component={list().ordered ? "ol" : "ul"} start={list().ordered ? list().start : undefined}>
                    <For each={list().items} keyed={false}>
                      {(item) => (
                        <li style={{ "--_depth": item().depth }}>
                          <Inline items={item().inline} live={props.live} />
                        </li>
                      )}
                    </For>
                  </Dynamic>
                )}
              </Match>
              <Match when={as("table")}>
                {(table) => (
                  <div data-sd-ai-table="" role="region" aria-label="Table" tabindex="0">
                    <table>
                      <thead>
                        <tr>
                          <For each={table().head} keyed={false}>
                            {(cell) => (
                              <th scope="col">
                                <Inline items={cell()} live={props.live} />
                              </th>
                            )}
                          </For>
                        </tr>
                      </thead>
                      <tbody>
                        <For each={table().rows} keyed={false}>
                          {(row) => (
                            <tr>
                              <For each={row()} keyed={false}>
                                {(cell) => (
                                  <td>
                                    <Inline items={cell()} live={props.live} />
                                  </td>
                                )}
                              </For>
                            </tr>
                          )}
                        </For>
                      </tbody>
                    </table>
                  </div>
                )}
              </Match>
              <Match when={as("rule")}>
                <hr />
              </Match>
            </Switch>
          )
        }}
      </For>
    </div>
  )
}

function Files(props: { files: ChatFile[] }) {
  return (
    <div data-sd-ai-files="">
      <For each={props.files} keyed={(file) => file.id}>
        {(file) => (
          <Show
            when={file().url}
            fallback={
              <span data-sd-ai-file="">
                <Icon name="file" />
                <span>{file().name}</span>
                <small>{file().size}</small>
              </span>
            }
          >
            <img src={file().url} alt={file().name} />
          </Show>
        )}
      </For>
    </div>
  )
}

function Question(props: { entry: ChatEntry; chat: AiChatStore; sent: boolean }) {
  let field: HTMLTextAreaElement | undefined
  let root!: HTMLDivElement
  const [editing, setEditing] = createSignal(false)
  const [draft, setDraft] = createSignal("")
  const text = () => messageText(props.entry.message)
  const open = () => {
    setDraft(text())
    setEditing(true)
    requestAnimationFrame(() => field?.focus())
  }
  const close = () => {
    setEditing(false)
    requestAnimationFrame(() => root.querySelector<HTMLElement>('[aria-label="Edit message"]')?.focus())
  }
  const save = () => {
    if (draft().trim()) props.chat.edit(props.entry.message.id, draft().trim())
  }
  return (
    <div
      ref={root}
      data-sd-ai-question=""
      data-fresh={props.sent ? "" : undefined}
      data-editing={editing() ? "" : undefined}
    >
      <Show when={props.entry.message.files}>{(files) => <Files files={files()} />}</Show>
      <Show
        when={editing()}
        fallback={
          <Message
            from="user"
            actions={
              <>
                <BranchPicker
                  index={props.entry.version}
                  count={props.entry.versions.length}
                  onIndexChange={(index) => props.chat.choose(props.entry.message, props.entry.versions[index - 1])}
                />
                <MessageAction label="Edit message" onClick={open}>
                  <Icon name="edit" />
                </MessageAction>
                <MessageCopy text={text()} label="Copy message" />
              </>
            }
          >
            {text()}
          </Message>
        }
      >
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
            value={draft()}
            onValueChange={(value) => setDraft(value)}
            onSubmit={save}
          />
          <div>
            <Button variant="ghost" size="sm" onClick={close}>
              Cancel
            </Button>
            <Button size="sm" aria-label="Send edited message" disabled={!draft().trim()} onClick={save}>
              Send
            </Button>
          </div>
        </div>
      </Show>
    </div>
  )
}

function Answer(props: { entry: ChatEntry; chat: AiChatStore }) {
  const message = () => props.entry.message
  const live = () => message().status === "streaming"
  const last = () => message().parts.at(-1)
  const settled = () => !live() && message().status !== "awaiting"
  return (
    <div data-sd-ai-answer="" data-status={message().status} aria-busy={live() ? "true" : undefined}>
      <Message
        from="assistant"
        actions={
          settled() ? (
            <>
              <Show when={messageText(message())}>
                <MessageCopy text={messageText(message())} label="Copy answer" />
              </Show>
              <Show when={message().status !== "error"}>
                <MessageAction label="Try again" onClick={() => props.chat.retry(message().id)}>
                  <Icon name="retry" />
                </MessageAction>
              </Show>
              <BranchPicker
                index={props.entry.version}
                count={props.entry.versions.length}
                onIndexChange={(index) => props.chat.choose(message(), props.entry.versions[index - 1])}
              />
            </>
          ) : undefined
        }
      >
        <div data-sd-ai-parts="">
          <For each={message().parts} keyed={false}>
            {(part) => {
              const as = <K extends ReturnType<typeof part>["type"]>(type: K) => {
                const value = part()
                return value.type === type ? (value as Extract<typeof value, { type: K }>) : undefined
              }
              return (
                <Switch>
                  <Match when={as("text")}>
                    {(item) => <Prose text={item().text} live={live() && part() === last()} />}
                  </Match>
                  <Match when={as("reasoning")}>
                    {(item) => (
                      <Reasoning streaming={live() && part() === last()} elapsed={item().elapsed}>
                        <Prose text={item().text} live={false} />
                      </Reasoning>
                    )}
                  </Match>
                  <Match when={as("sources")}>
                    {(item) => (
                      <div data-sd-ai-sources="">
                        <Citation sources={item().sources} />
                      </div>
                    )}
                  </Match>
                  <Match when={as("tool")}>
                    {(item) => (
                      <>
                        <Show when={item().tool.approval}>
                          <ApprovalRequest
                            title={item().tool.title ?? item().tool.name}
                            detail={item().tool.detail}
                            tier={item().tool.approval}
                            decision={
                              item().tool.status === "awaiting"
                                ? undefined
                                : item().tool.status === "denied"
                                  ? "denied"
                                  : "approved"
                            }
                            onDecision={(decision) =>
                              props.chat.decide(message().id, item().tool.id, decision === "approved")
                            }
                          />
                        </Show>
                        <Show when={!item().tool.approval || item().tool.status === "error"}>
                          <ToolCall
                            name={item().tool.title ?? item().tool.name}
                            detail={item().tool.approval ? undefined : item().tool.detail}
                            status={item().tool.status}
                            duration={item().tool.duration}
                            output={item().tool.output}
                          />
                        </Show>
                      </>
                    )}
                  </Match>
                </Switch>
              )
            }}
          </For>
          <Show when={live() && last()?.type !== "text" && last()?.type !== "reasoning"}>
            <ThinkingIndicator />
          </Show>
          <Show when={message().status === "stopped"}>
            <p data-sd-ai-note="">You stopped this answer.</p>
          </Show>
          <Show when={message().status === "error"}>
            <div data-sd-ai-error="" role="alert">
              <StatusGlyph status="error" />
              <p>{message().error}</p>
              <Button variant="outline" size="sm" onClick={() => props.chat.retry(message().id)}>
                Retry
              </Button>
            </div>
          </Show>
        </div>
      </Message>
    </div>
  )
}

function ThreadRow(props: { thread: ChatThread; active: boolean; chat: AiChatStore; onOpen: () => void }) {
  let row!: HTMLLIElement
  const [draft, setDraft] = createSignal<string>()
  const status = () => chatThreadStatus(props.thread)
  const rename = () => {
    setDraft(props.thread.title)
    requestAnimationFrame(() => row.querySelector("input")?.select())
  }
  const finish = (save: boolean) => {
    const title = draft()?.trim()
    if (draft() === undefined) return
    setDraft(undefined)
    if (save && title) props.chat.rename(props.thread.id, title)
  }
  return (
    <li ref={row} data-sd-ai-thread="" data-active={props.active ? "" : undefined}>
      <Show
        when={draft() === undefined}
        fallback={
          <Input
            aria-label={`Rename ${props.thread.title}`}
            value={draft() ?? ""}
            onValueChange={(value) => setDraft(value)}
            onBlur={() => finish(true)}
            onKeyDown={(event: KeyboardEvent) => {
              if (event.key !== "Enter" && event.key !== "Escape") return
              event.preventDefault()
              event.stopPropagation()
              finish(event.key === "Enter")
              requestAnimationFrame(() => row.querySelector("button")?.focus())
            }}
          />
        }
      >
        <Button
          variant="ghost"
          aria-current={props.active ? "page" : undefined}
          onClick={() => {
            props.chat.select(props.thread.id)
            props.onOpen()
          }}
        >
          <span>{props.thread.title}</span>
          <Show when={status()}>
            {(value) => (
              <>
                <StatusGlyph status={threadGlyphs[value()].status} />
                <span data-sd-ai-readable="">{threadGlyphs[value()].label}</span>
              </>
            )}
          </Show>
        </Button>
        <Menu>
          <MenuTrigger variant="ghost" size="icon" aria-label={`Options for ${props.thread.title}`}>
            <Icon name="more" />
          </MenuTrigger>
          <MenuContent align="end">
            <MenuItem onClick={rename}>Rename</MenuItem>
            <MenuItem data-destructive="" onClick={() => props.chat.remove(props.thread.id)}>
              Delete
            </MenuItem>
          </MenuContent>
        </Menu>
      </Show>
    </li>
  )
}

function Threads(props: { state: ChatState; chat: AiChatStore; onOpen: () => void; onNew: () => void }) {
  const [query, setQuery] = createSignal("")
  const groups = createMemo(() => groupChatThreads(props.state.threads, query()))
  return (
    <div data-sd-ai-threads="">
      <Button variant="outline" onClick={() => props.onNew()}>
        <Icon name="compose" />
        New chat
      </Button>
      <div data-sd-ai-search="">
        <Icon name="search" />
        <Input
          type="search"
          aria-label="Search chats"
          placeholder="Search"
          value={query()}
          onValueChange={(value) => setQuery(value)}
        />
      </div>
      <div data-sd-ai-list="">
        <For each={groups()} keyed={(group) => group.label}>
          {(group) => (
            <section aria-label={group().label}>
              <span aria-hidden="true">{group().label}</span>
              <ul>
                <For each={group().threads} keyed={(thread) => thread.id}>
                  {(thread) => (
                    <ThreadRow
                      thread={thread()}
                      active={thread().id === props.state.active}
                      chat={props.chat}
                      onOpen={props.onOpen}
                    />
                  )}
                </For>
              </ul>
            </section>
          )}
        </For>
        <Show when={!groups().length}>
          <p>{query() ? "No chats match." : "Your chats will appear here."}</p>
        </Show>
      </div>
      <Show when={props.state.removed}>
        {(removed) => (
          <div data-sd-ai-removed="" role="status">
            <span>Deleted “{removed().thread.title}”</span>
            <Button variant="ghost" size="sm" aria-label="Undo delete" onClick={() => props.chat.restore()}>
              Undo
            </Button>
          </div>
        )}
      </Show>
    </div>
  )
}

export function AiChat(props: AiChatProps) {
  const chat = createAiChat(() => ({ respond: props.respond, onThreadsChange: props.onThreadsChange }), {
    get models() {
      return props.models
    },
    get defaultThreads() {
      return props.defaultThreads
    },
    get defaultThread() {
      return props.defaultThread
    },
    get defaultModel() {
      return props.defaultModel
    },
  })
  const [state, setState] = createSignal(chat.get())
  const [drawer, setDrawer] = createSignal(false)
  const [dropping, setDropping] = createSignal(false)
  let main!: HTMLElement
  let picker!: HTMLInputElement
  onSettled(() => {
    const stop = chat.subscribe(() => setState(chat.get()))
    return () => {
      stop()
      chat.destroy()
    }
  })
  const thread = createMemo(() => state().threads.find((item) => item.id === state().active))
  const path = createMemo(() => chatPath(thread()))
  const running = () => path().at(-1)?.message.status === "streaming"
  const focus = () =>
    requestAnimationFrame(() => main.querySelector<HTMLElement>("[data-sd-composer-box] textarea")?.focus())
  const settle = (mutate: () => void) =>
    flipKeyed(main, "[data-sd-ai-dock]", "data-sd-ai-dock", () => {
      mutate()
      return true
    })
  const begin = () => {
    settle(() => chat.select())
    setDrawer(false)
    focus()
  }
  const send = (text: string) => {
    if (thread()) chat.send(text)
    else settle(() => chat.send(text))
  }
  createEffect(
    () => state().sent,
    (sent) => {
      if (!sent) return
      const viewport = main.querySelector<HTMLElement>("[data-sd-conversation-viewport]")
      if (viewport) viewport.scrollTop = viewport.scrollHeight
    },
  )
  const list = () => <Threads state={state()} chat={chat} onOpen={() => setDrawer(false)} onNew={begin} />

  return (
    <div data-slot="ai-chat">
      <aside aria-label="Chats">{list()}</aside>
      <section
        aria-label="Chat"
        data-sd-ai-main=""
        ref={main}
        data-empty={thread() ? undefined : ""}
        onPaste={(event) => {
          const files = event.clipboardData?.files
          if (!files?.length) return
          event.preventDefault()
          void chat.attach(files)
        }}
        onDragOver={(event) => {
          if (!event.dataTransfer?.types.includes("Files")) return
          event.preventDefault()
          setDropping(true)
        }}
        onDragLeave={(event) => {
          if (!main.contains(event.relatedTarget as Node | null)) setDropping(false)
        }}
        onDrop={(event) => {
          setDropping(false)
          if (!event.dataTransfer?.files.length) return
          event.preventDefault()
          void chat.attach(event.dataTransfer.files)
        }}
      >
        <header>
          <Drawer open={drawer()} onOpenChange={(open) => setDrawer(open)} side="left">
            <DrawerTrigger variant="ghost" size="icon" aria-label="Open chats">
              <Icon name="menu" />
            </DrawerTrigger>
            <DrawerContent data-sd-ai-drawer="">
              <DrawerTitle>Chats</DrawerTitle>
              {list()}
            </DrawerContent>
          </Drawer>
          <Dynamic component={`h${props.headingLevel ?? 1}` as const} data-slot="ai-chat-title">
            {thread()?.title ?? "New chat"}
          </Dynamic>
          <Button variant="ghost" size="icon" aria-label="Start a new chat" onClick={begin}>
            <Icon name="compose" />
          </Button>
        </header>
        <Show
          when={state().active}
          keyed
          fallback={<p data-sd-ai-greeting="">{props.greeting ?? "What do you want to know?"}</p>}
        >
          <Conversation label="Messages">
            <For each={path()} keyed={(entry) => entry.message.id}>
              {(entry) => (
                <Show when={entry().message.role === "user"} fallback={<Answer entry={entry()} chat={chat} />}>
                  <Question entry={entry()} chat={chat} sent={entry().message.id === state().sent} />
                </Show>
              )}
            </For>
          </Conversation>
        </Show>
        <div data-sd-ai-dock="composer">
          <Show when={state().notice}>
            <p data-sd-ai-note="" role="alert">
              {state().notice}
            </p>
          </Show>
          <PromptComposer
            placeholder={props.placeholder ?? "Ask anything"}
            running={running()}
            attachments={state().files}
            onRemoveAttachment={chat.detach}
            queue={state().queue[state().active ?? ""]}
            onRemoveQueued={chat.unqueue}
            onSubmit={send}
            onStop={chat.stop}
          >
            <Button variant="ghost" size="icon" aria-label="Attach files" onClick={() => picker.click()}>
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
              value={state().model}
              onValueChange={(value) => value && chat.setModel(value)}
            />
          </PromptComposer>
        </div>
        <Show when={!thread() && props.suggestions?.length}>
          <Suggestions items={props.suggestions ?? []} onSelect={send} />
        </Show>
        <Show when={dropping()}>
          <div data-sd-ai-drop="" aria-hidden="true">
            Drop to attach
          </div>
        </Show>
      </section>
    </div>
  )
}
