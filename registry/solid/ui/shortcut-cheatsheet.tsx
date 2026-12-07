import { createSignal, For } from "solid-js"
import { Input } from "./input"
import { Button } from "./button"
import { shortcuts, keycaps, type Shortcut, type ShortcutCategory } from "@/lib/sodium-shortcut-cheatsheet"
import "./shortcut-cheatsheet.css"

export type { Shortcut, ShortcutCategory }
export type ShortcutCheatsheetProps = { items?: readonly Shortcut[]; onTest?: (shortcut: Shortcut) => void }
type Filter = "All" | ShortcutCategory
const filters: Filter[] = ["All", "Navigation", "Editing", "Agent"]

export function ShortcutCheatsheet(props: ShortcutCheatsheetProps = {}) {
  const [category, setCategory] = createSignal<Filter>("All")
  const [query, setQuery] = createSignal("")
  const [pinned, setPinned] = createSignal<string[]>([])
  const [favorites, setFavorites] = createSignal(false)
  const [tested, setTested] = createSignal<string[]>([])
  const [result, setResult] = createSignal("")
  const all = () => props.items ?? shortcuts
  const visible = () => all().filter(item =>
    (category() === "All" || item.category === category()) &&
    (!favorites() || pinned().includes(item.id)) &&
    [item.label, item.category, item.keys.join(" ")].join(" ").toLowerCase().includes(query().trim().toLowerCase()))
  function pin(item: Shortcut) {
    setPinned(old => old.includes(item.id) ? old.filter(id => id !== item.id) : [...old, item.id])
  }
  function test(item: Shortcut) {
    setTested([...item.keys])
    setResult(item.label)
    props.onTest?.(item)
  }
  function capture(event: KeyboardEvent) {
    if (event.key === "Tab" || event.key === "Escape") return
    event.preventDefault()
    if (event.repeat) return
    const next = keycaps(event)
    const prior = tested()
    const direct = all().find(item => item.keys.join(" ") === next.join(" "))
    const sequence = next.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey
      ? all().find(item => item.keys.join(" ") === [...prior.slice(-1), ...next].join(" ")) : undefined
    const match = direct ?? sequence
    if (match) test(match)
    else { setTested(next); setResult("No matching shortcut") }
  }

  return <section data-slot="shortcut-cheatsheet" aria-label="Keyboard shortcuts">
    <header data-sc-head=""><h2>Keyboard shortcuts</h2><Button size="sm" variant={favorites() ? "secondary" : "ghost"} aria-pressed={favorites() ? "true" : "false"} onClick={() => setFavorites(old => !old)}>Pinned ({pinned().length})</Button></header>
    <Input aria-label="Search shortcuts" placeholder="Search shortcuts…" value={query()} onValueChange={setQuery} />
    <div data-sc-filters="" role="group" aria-label="Shortcut categories">
      <For each={filters}>{filter => <Button variant={category() === filter ? "primary" : "ghost"} size="sm" aria-pressed={category() === filter ? "true" : "false"} onClick={() => setCategory(filter)}>{filter}</Button>}</For>
    </div>
    <div data-sc-list="">
      <For each={visible()}>{item => <div data-sc-row="">
        <Button variant="ghost" data-sc-test="" aria-label={`Test ${item.label}`} onClick={() => test(item)}>
          <span>{item.label}</span><span data-sc-keys=""><For each={item.keys}>{key => <kbd>{key}</kbd>}</For></span>
        </Button>
        <Button size="icon" variant="ghost" data-sc-pin="" aria-label={`Pin ${item.label}`} aria-pressed={pinned().includes(item.id) ? "true" : "false"} onClick={() => pin(item)}>
          <svg viewBox="0 0 16 16" fill={pinned().includes(item.id) ? "currentColor" : "none"} stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="m8 2 1.9 3.8 4.2.6-3.1 3 0.8 4.2L8 11.7l-3.8 1.9.8-4.2-3.1-3 4.2-.6Z" /></svg>
        </Button>
      </div>}</For>
      {!visible().length && <p data-sc-muted="">No matching shortcuts.</p>}
    </div>
    <footer data-sc-tester="">
      <Button variant="outline" aria-label="Capture shortcut" onKeyDown={event => capture(event)}>Press keys to test</Button>
      <div role="status" data-sc-result="">
        <span data-sc-keys=""><For each={tested()}>{key => <kbd>{key}</kbd>}</For></span>
        <span>{result() || "Choose a shortcut or focus the tester."}</span>
      </div>
    </footer>
  </section>
}
