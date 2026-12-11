import { createMemo, createSignal, For, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Button } from "./button"
import { Input, InputClear, InputGroup } from "./input"
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select"
import { Textarea } from "./textarea"
import {
  allPrompts,
  cleanPromptDraft,
  filterPrompts,
  groupPrompts,
  promptCategories,
  promptCategory,
  type PromptDraft,
  type PromptTemplate,
} from "@/lib/sodium-prompt-library"
import "./prompt-library.css"

export type { PromptDraft, PromptTemplate }
export type PromptLibraryProps = {
  prompts: readonly PromptTemplate[]
  label?: string
  /** Optional receiving editor or draft controls, anchored beneath the preview. */
  children?: JSX.Element
  onInsert: (prompt: PromptTemplate) => void | Promise<void>
  /** Store the supplied draft and return its new stable ID. */
  onCreate?: (draft: PromptDraft) => string | Promise<string>
  /** Remove this ID from the caller's records after explicit confirmation. */
  onRemove?: (id: string) => void | Promise<void>
}

const emptyDraft: PromptDraft = { title: "", category: "", text: "" }

/** Browse caller-owned saved prompts and insert, create or remove them. */
export function PromptLibrary(props: PromptLibraryProps) {
  const [query, setQuery] = createSignal("")
  const [category, setCategory] = createSignal(allPrompts)
  const [selected, setSelected] = createSignal("")
  const [creating, setCreating] = createSignal(false)
  const [draft, setDraft] = createSignal<PromptDraft>(emptyDraft)
  const [confirming, setConfirming] = createSignal("")
  const [busy, setBusy] = createSignal(false)
  const [feedback, setFeedback] = createSignal("")
  const [error, setError] = createSignal("")
  const categories = createMemo(() => promptCategories(props.prompts))
  const activeCategory = () => (categories().some((item) => item.value === category()) ? category() : allPrompts)
  const visible = createMemo(() => filterPrompts(props.prompts, query(), activeCategory()))
  const groups = createMemo(() => groupPrompts(visible()))
  const current = () => visible().find((prompt) => prompt.id === selected()) ?? visible()[0]
  const validDraft = () => cleanPromptDraft(draft())
  const confirmCurrent = () => !!confirming() && confirming() === current()?.id
  let root!: HTMLElement
  let locked = false

  function focus(selector: string) {
    requestAnimationFrame(() => {
      if (root?.isConnected && (document.activeElement === document.body || root.contains(document.activeElement)))
        root.querySelector<HTMLElement>(selector)?.focus()
    })
  }

  function clearFeedback() {
    setFeedback("")
    setError("")
    setConfirming("")
  }

  function selectPrompt(id: string) {
    setSelected(id)
    setCreating(false)
    clearFeedback()
  }

  function openCreate() {
    setCreating(true)
    clearFeedback()
    focus("[data-sd-prompt-new-title]")
  }

  function cancelCreate() {
    setCreating(false)
    clearFeedback()
    focus("[data-sd-prompt-new]")
  }

  async function perform<T>(operation: () => T | Promise<T>, success: (result: T) => void, message: string) {
    if (locked) return
    locked = true
    setBusy(true)
    setError("")
    setFeedback("")
    try {
      success(await operation())
    } catch {
      setError(message)
    } finally {
      locked = false
      setBusy(false)
    }
  }

  function insert() {
    const prompt = current()
    if (!prompt) return
    return perform(
      () => props.onInsert(prompt),
      () => setFeedback("Inserted " + prompt.title + "."),
      "Could not insert the prompt. Try again.",
    )
  }

  function create() {
    const value = validDraft()
    if (!value || !props.onCreate) return
    return perform(
      () => props.onCreate!(value),
      (id) => {
        setSelected(id)
        setQuery("")
        setCategory(allPrompts)
        setCreating(false)
        setDraft(emptyDraft)
        setFeedback("Saved " + value.title + ".")
        focus("[data-sd-prompt-insert]")
      },
      "Could not save the prompt. Try again.",
    )
  }

  function remove() {
    const prompt = current()
    if (!prompt || !confirmCurrent() || !props.onRemove) return
    return perform(
      () => props.onRemove!(prompt.id),
      () => {
        setConfirming("")
        setSelected((id) => (id === prompt.id ? "" : id))
        setFeedback("Removed " + prompt.title + ".")
        focus("[data-sd-prompt-search]")
      },
      "Could not remove the prompt. Try again.",
    )
  }

  const changeDraft = (key: keyof PromptDraft, value: string) => setDraft((draft) => ({ ...draft, [key]: value }))

  return (
    <section
      data-sodium-block="prompt-library"
      data-slot="prompt-library"
      data-creating={creating() ? "" : undefined}
      aria-label={props.label ?? "Prompt library"}
      ref={root}
    >
      <header data-sd-prompt-header="">
        <div data-sd-prompt-heading="">
          <h2>{props.label ?? "Prompt library"}</h2>
        </div>
        <Show when={props.onCreate}>
          <Button variant="ghost" size="sm" data-sd-prompt-new="" disabled={busy() || creating()} onClick={openCreate}>
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="M8 3.5v9M3.5 8h9" />
            </svg>
            New prompt
          </Button>
        </Show>
      </header>

      <div data-sd-prompt-filters="">
        <InputGroup>
          <svg
            data-sd-prompt-search-icon=""
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <circle cx="6.8" cy="6.8" r="4" />
            <path d="m10 10 3 3" />
          </svg>
          <Input
            value={query()}
            data-sd-prompt-search=""
            placeholder="Search prompts"
            aria-label="Search saved prompts"
            disabled={busy()}
            onValueChange={(value) => {
              setQuery(value)
              clearFeedback()
            }}
          />
          <InputClear aria-label="Clear prompt search" />
        </InputGroup>
        <div data-sd-prompt-category-filter="">
          <Select
            items={categories()}
            value={activeCategory()}
            disabled={busy()}
            onValueChange={(value) => {
              setCategory(value ?? allPrompts)
              clearFeedback()
            }}
          >
            <SelectTrigger aria-label="Prompt category" />
            <SelectContent>
              <For each={categories()}>{(item) => <SelectItem value={item.value}>{item.label}</SelectItem>}</For>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div data-sd-prompt-body="">
        <div data-sd-prompt-collection="">
          <div data-sd-prompt-results="" role="status">
            {visible().length === props.prompts.length
              ? visible().length + (visible().length === 1 ? " prompt" : " prompts")
              : visible().length + " of " + props.prompts.length + " prompts"}
          </div>
          <Show when={visible().length} fallback={<p data-sd-prompt-empty="">No matching prompts.</p>}>
            <div aria-label="Saved prompts" role="region" data-sd-prompt-list="">
              <For each={groups()}>
                {(group) => (
                  <div data-sd-prompt-group="">
                    <Show when={activeCategory() === allPrompts}>
                      <div data-sd-prompt-group-label="">{group.category}</div>
                    </Show>
                    <ul aria-label={group.category + " prompts"}>
                      <For each={group.prompts}>
                        {(prompt) => (
                          <li data-prompt-id={prompt.id}>
                            <Button
                              variant="ghost"
                              data-sd-prompt-row=""
                              data-selected={!creating() && current()?.id === prompt.id ? "" : undefined}
                              aria-pressed={!creating() && current()?.id === prompt.id ? "true" : "false"}
                              aria-label={`Preview ${prompt.title} (${promptCategory(prompt.category)})`}
                              disabled={busy()}
                              onClick={() => selectPrompt(prompt.id)}
                            >
                              <strong>{prompt.title}</strong>
                              <svg
                                viewBox="0 0 16 16"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="1.5"
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                aria-hidden="true"
                              >
                                <path d="m6.5 4.5 3.5 3.5-3.5 3.5" />
                              </svg>
                            </Button>
                          </li>
                        )}
                      </For>
                    </ul>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </div>

        <div data-sd-prompt-detail="">
          <Show
            when={creating()}
            fallback={
              <Show when={current()} fallback={<p data-sd-prompt-empty="">Select a saved prompt to preview it.</p>}>
                {(prompt) => (
                  <>
                    <div data-sd-prompt-detail-heading="">
                      <span>{promptCategory(prompt().category)}</span>
                      <h3>{prompt().title}</h3>
                    </div>
                    <div data-sd-prompt-text="" role="region" aria-label="Saved prompt text" tabindex={0}>
                      {prompt().text}
                    </div>
                    <Show
                      when={confirmCurrent()}
                      fallback={
                        <div data-sd-prompt-actions="">
                          <Show when={props.onRemove}>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={busy()}
                              data-sd-prompt-remove=""
                              onClick={() => {
                                setConfirming(prompt().id)
                                setFeedback("")
                                setError("")
                                focus("[data-sd-prompt-cancel-remove]")
                              }}
                            >
                              Remove prompt
                            </Button>
                          </Show>
                          <Button size="sm" data-sd-prompt-insert="" disabled={busy()} onClick={insert}>
                            Insert prompt
                            <svg
                              viewBox="0 0 16 16"
                              fill="none"
                              stroke="currentColor"
                              stroke-width="1.5"
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M8 3.5v8M4.5 8 8 11.5 11.5 8" />
                            </svg>
                          </Button>
                        </div>
                      }
                    >
                      <div data-sd-prompt-confirm="">
                        <p>Remove this saved prompt?</p>
                        <div data-sd-prompt-actions="">
                          <Button
                            variant="outline"
                            size="sm"
                            data-sd-prompt-cancel-remove=""
                            disabled={busy()}
                            onClick={() => {
                              setConfirming("")
                              focus("[data-sd-prompt-remove]")
                            }}
                          >
                            Cancel removal
                          </Button>
                          <Button variant="danger" size="sm" disabled={busy()} onClick={remove}>
                            Remove saved prompt
                          </Button>
                        </div>
                      </div>
                    </Show>
                  </>
                )}
              </Show>
            }
          >
            <div data-sd-prompt-form="">
              <h3>New prompt</h3>
              <label>
                Title
                <Input
                  data-sd-prompt-new-title=""
                  aria-label="Prompt title"
                  placeholder="Name this prompt"
                  disabled={busy()}
                  value={draft().title}
                  onValueChange={(value) => changeDraft("title", value)}
                />
              </label>
              <label>
                Category
                <Input
                  aria-label="New prompt category"
                  placeholder="e.g. Writing"
                  disabled={busy()}
                  value={draft().category}
                  onValueChange={(value) => changeDraft("category", value)}
                />
              </label>
              <label>
                Prompt
                <Textarea
                  aria-label="Prompt text"
                  placeholder="Write the reusable prompt"
                  rows={3}
                  autosize={false}
                  disabled={busy()}
                  value={draft().text}
                  onValueChange={(value) => changeDraft("text", value)}
                />
              </label>
              <div data-sd-prompt-actions="">
                <Button variant="ghost" size="sm" disabled={busy()} onClick={cancelCreate}>
                  Cancel
                </Button>
                <Button size="sm" disabled={busy() || !validDraft()} onClick={create}>
                  Save prompt
                </Button>
              </div>
            </div>
          </Show>
          <Show when={feedback() || error()}>
            <div data-sd-prompt-notices="">
              <Show when={feedback()}>
                <p data-sd-prompt-feedback="" role="status">
                  {feedback()}
                </p>
              </Show>
              <Show when={error()}>
                <p data-sd-prompt-error="" role="alert">
                  {error()}
                </p>
              </Show>
            </div>
          </Show>
          <Show when={props.children !== undefined}>
            <div data-sd-prompt-recipient="">{props.children}</div>
          </Show>
        </div>
      </div>
    </section>
  )
}
