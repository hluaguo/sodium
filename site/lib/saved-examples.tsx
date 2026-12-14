import { createMemo, createSignal, For, onSettled, Show } from "solid-js"
import { DialogTrigger } from "@ui-sdk/solid/dialog"
import { buttonAttrs } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { itemHref } from "./catalog"
import { ClearIcon } from "./icons"
import { notify, notifyUndoable } from "./notify"
import { exampleInfo } from "./example-info"
import "./saved-examples.css"

const KEY = "sodium:saved-examples"

function readSaved(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    if (Array.isArray(stored))
      return [...new Set(stored.filter((id): id is string => typeof id === "string" && !!exampleInfo(id)))]
  } catch {}
  return []
}

const [saved, setSaved] = createSignal(readSaved())
const [open, setOpen] = createSignal(false)
const [temporary, setTemporary] = createSignal(false)

function persist(ids: string[]) {
  setSaved(ids)
  try {
    localStorage.setItem(KEY, JSON.stringify(ids))
    setTemporary(false)
  } catch {
    if (!temporary()) notify("Storage unavailable", { description: "Saved examples will last until you reload." })
    setTemporary(true)
  }
}

export function openSaved() {
  setOpen(true)
}

function Bookmark() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M4.5 2h7A1.5 1.5 0 0 1 13 3.5V14l-5-3-5 3V3.5A1.5 1.5 0 0 1 4.5 2Z" />
    </svg>
  )
}

function toggleSaved(id: string) {
  const index = saved().indexOf(id)
  if (index < 0) {
    persist([...saved(), id])
    return
  }
  persist(saved().toSpliced(index, 1))
  notifyUndoable("Removed " + exampleInfo(id)!.title + " from saved", () => {
    if (!saved().includes(id)) persist(saved().toSpliced(index, 0, id))
  })
}

export function bookmarkCommand(id: string) {
  const name = exampleInfo(id)!.title
  return {
    id: "bookmark",
    label: saved().includes(id) ? "Remove " + name + " from saved" : "Save " + name,
    detail: "Manage saved examples in this browser",
    key: "s",
    keywords: ["bookmark", "save", "star", "favorite"],
    run: () => toggleSaved(id),
  }
}

export function SaveExample(props: { id: string }) {
  const title = () => exampleInfo(props.id)!.title
  const active = createMemo(() => saved().includes(props.id))
  return (
    <button
      type="button"
      class="save-example"
      aria-label={"Save " + title()}
      title={(active() ? "Remove from saved · " : "Save example · ") + title()}
      aria-pressed={active() ? "true" : "false"}
      data-agent-hidden
      onClick={() => toggleSaved(props.id)}
    >
      <Bookmark />
    </button>
  )
}

export function SavedExamples() {
  let list: HTMLUListElement | undefined
  let title: HTMLHeadingElement | undefined
  let undoButton: HTMLButtonElement | undefined
  const [removed, setRemoved] = createSignal<{ ids: string[]; index: number }>()
  const close = () => {
    setRemoved(undefined)
    setOpen(false)
  }
  const remove = (id?: string) => {
    const index = id ? saved().indexOf(id) : 0
    if (index < 0) return
    const buttons = list?.querySelectorAll<HTMLButtonElement>("button")
    const target = id && (buttons?.[index + 1] ?? buttons?.[index - 1])
    if (target) target.focus({ preventScroll: true })
    else title?.focus({ preventScroll: true })
    setRemoved({ ids: id ? [id] : saved(), index })
    persist(id ? saved().toSpliced(index, 1) : [])
  }
  const undo = () => {
    const last = removed()
    if (!last) return
    const ids = last.ids.filter((id) => !saved().includes(id))
    persist(saved().toSpliced(last.index, 0, ...ids))
    if (document.activeElement === undoButton) title?.focus({ preventScroll: true })
    setRemoved(undefined)
  }
  onSettled(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== KEY && event.key !== null) return
      setSaved(readSaved())
      setRemoved(undefined)
    }
    window.addEventListener("storage", sync)
    return () => window.removeEventListener("storage", sync)
  })
  return (
    <Dialog open={open()} onOpenChange={(next) => (next ? openSaved() : close())}>
      <DialogTrigger
        class="saved-trigger chrome-glass"
        title="Saved examples"
        aria-label="Saved examples"
        aria-description={saved().length + " saved"}
      >
        <Bookmark />
        <Show when={saved().length}>
          <span>{saved().length}</span>
        </Show>
      </DialogTrigger>
      <DialogContent class="saved-examples" data-agent-hidden>
        <DialogTitle ref={title} tabindex={-1}>
          Saved examples
        </DialogTitle>
        <Show when={temporary()}>
          <p role="status">Browser storage is unavailable. This list lasts until you reload.</p>
        </Show>
        <Show
          when={saved().length}
          fallback={
            <p>
              <a href="/components" onClick={close}>
                Browse components
              </a>{" "}
              to bookmark examples.
            </p>
          }
        >
          <ul ref={list} aria-label="Saved examples">
            <For each={saved()}>
              {(id) => {
                const { item, variant, title } = exampleInfo(id)!
                return (
                  <li>
                    <a href={itemHref(item) + (variant ? "#variant-" + variant : "")} onClick={close}>
                      <span>{title}</span>
                      <span>
                        {variant
                          ? "Variant"
                          : item.layer === "template"
                            ? "Template"
                            : (item.block?.group ?? "Component")}
                      </span>
                    </a>
                    <button
                      type="button"
                      aria-label={"Remove " + title + " from saved"}
                      title="Remove"
                      onClick={() => remove(id)}
                    >
                      <ClearIcon />
                    </button>
                  </li>
                )
              }}
            </For>
          </ul>
        </Show>
        <footer>
          <Show
            when={removed()}
            fallback={
              <Show when={saved().length}>
                <button {...buttonAttrs("ghost", "sm")} type="button" onClick={() => remove()}>
                  Clear all
                </button>
              </Show>
            }
          >
            <button {...buttonAttrs("ghost", "sm")} ref={undoButton} type="button" onClick={undo}>
              Undo
            </button>
          </Show>
        </footer>
      </DialogContent>
    </Dialog>
  )
}
