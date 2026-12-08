"use client"
import { useState, useRef } from "react"
import { Input } from "./input"
import { Button } from "./button"
import { shortcuts, keycaps, type Shortcut, type ShortcutCategory } from "@/lib/sodium-shortcut-cheatsheet"
import { flipPresence } from "@/lib/sodium-flip"
import "./shortcut-cheatsheet.css"

function useBlockState<T>(initial: T | (() => T)) {
  const [value, set] = useState(initial)
  return [() => value, set] as const
}

export type { Shortcut, ShortcutCategory }
export type ShortcutCheatsheetProps = { items?: readonly Shortcut[]; onTest?: (shortcut: Shortcut) => void }
type Filter = "All" | ShortcutCategory
const filters: Filter[] = ["All", "Navigation", "Editing", "Agent"]

export function ShortcutCheatsheet(props: ShortcutCheatsheetProps = {}) {
  const [category, setCategory] = useBlockState<Filter>("All")
  const [query, setQuery] = useBlockState("")
  const [pinned, setPinned] = useBlockState<string[]>([])
  const [favorites, setFavorites] = useBlockState(false)
  const [tested, setTested] = useBlockState<string[]>([])
  const [result, setResult] = useBlockState("")
  const [pressed, setPressed] = useBlockState<string[]>([])
  const [selected, setSelected] = useBlockState("")
  const list = useRef<HTMLDivElement>(null)
  const changeList = (update: () => void) =>
    flipPresence(list.current, "[data-sc-row]", "data-sc-row", () => {
      update()
      return true
    })
  const all = () => props.items ?? shortcuts
  const visible = () =>
    all().filter(
      (item) =>
        (category() === "All" || item.category === category()) &&
        (!favorites() || pinned().includes(item.id)) &&
        [item.label, item.category, item.keys.join(" ")].join(" ").toLowerCase().includes(query().trim().toLowerCase()),
    )
  function pin(item: Shortcut) {
    const update = () =>
      setPinned((old) => (old.includes(item.id) ? old.filter((id) => id !== item.id) : [...old, item.id]))
    if (favorites()) changeList(update)
    else update()
  }
  function test(item: Shortcut) {
    setSelected(item.id)
    setTested([...item.keys])
    setResult(item.label)
    props.onTest?.(item)
  }
  function capture(event: KeyboardEvent) {
    if (event.key === "Tab" || event.key === "Escape") return
    event.preventDefault()
    if (event.repeat) return
    const next = keycaps(event)
    setPressed(next)
    const prior = tested()
    const direct = all().find((item) => item.keys.join(" ") === next.join(" "))
    const sequence =
      next.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey
        ? all().find((item) => item.keys.join(" ") === [...prior.slice(-1), ...next].join(" "))
        : undefined
    const match = direct ?? sequence
    if (match) test(match)
    else {
      setSelected("")
      setTested(next)
      setResult("No matching shortcut")
    }
  }

  function release(event: KeyboardEvent) {
    const released = keycaps({ key: event.key, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false })
    setPressed((old) =>
      old.filter(
        (key) =>
          !released.includes(key) &&
          (key !== "⌘" || event.metaKey || event.ctrlKey) &&
          (key !== "⌥" || event.altKey) &&
          (key !== "⇧" || event.shiftKey),
      ),
    )
  }

  return (
    <section data-slot="shortcut-cheatsheet" aria-label="Keyboard shortcuts">
      <header data-sc-head="">
        <h2>Keyboard shortcuts</h2>
        <Button
          size="sm"
          variant={favorites() ? "secondary" : "ghost"}
          aria-pressed={favorites() ? "true" : "false"}
          onClick={() => changeList(() => setFavorites((old) => !old))}
        >
          Pinned ({pinned().length})
        </Button>
      </header>
      <Input
        aria-label="Search shortcuts"
        placeholder="Search shortcuts…"
        value={query()}
        onValueChange={(value) => {
          if (value !== query()) changeList(() => setQuery(value))
        }}
      />
      <div data-sc-filters="" role="group" aria-label="Shortcut categories">
        {filters.map((filter) => (
          <Button
            key={filter}
            variant={category() === filter ? "primary" : "ghost"}
            size="sm"
            aria-pressed={category() === filter ? "true" : "false"}
            onClick={() => {
              if (category() !== filter) changeList(() => setCategory(filter))
            }}
          >
            {filter}
          </Button>
        ))}
      </div>
      <div data-sc-list="" ref={list}>
        {visible().map((item) => (
          <div key={item.id} data-sc-row={item.id}>
            <Button
              variant="ghost"
              data-sc-test=""
              data-selected={selected() === item.id ? "" : undefined}
              aria-label={`Test ${item.label}`}
              onClick={() => test(item)}
            >
              <span>{item.label}</span>
              <span data-sc-keys="">
                {item.keys.map((key) => (
                  <kbd key={key}>
                    <span>{key}</span>
                  </kbd>
                ))}
              </span>
            </Button>
            <Button
              size="icon"
              variant="ghost"
              data-sc-pin=""
              aria-label={`Pin ${item.label}`}
              aria-pressed={pinned().includes(item.id) ? "true" : "false"}
              onClick={() => pin(item)}
            >
              <svg
                viewBox="0 0 16 16"
                fill={pinned().includes(item.id) ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m8 2 1.9 3.8 4.2.6-3.1 3 0.8 4.2L8 11.7l-3.8 1.9.8-4.2-3.1-3 4.2-.6Z" />
              </svg>
            </Button>
          </div>
        ))}
        {!visible().length && <p data-sc-muted="">No matching shortcuts.</p>}
      </div>
      <footer data-sc-tester="">
        <Button
          variant="outline"
          aria-label="Capture shortcut"
          onKeyDown={(event) => capture(event.nativeEvent)}
          onKeyUp={(event) => release(event.nativeEvent)}
          onBlur={() => setPressed([])}
        >
          Press keys to test
        </Button>
        <div role="status" data-sc-result="" data-match={selected() ? "" : undefined}>
          <span data-sc-keys="">
            {tested().map((key) => (
              <kbd key={key} data-pressed={pressed().includes(key) ? "" : undefined}>
                <span>{key}</span>
              </kbd>
            ))}
          </span>
          <span>{result() || "Choose a shortcut or focus the tester."}</span>
        </div>
      </footer>
    </section>
  )
}
