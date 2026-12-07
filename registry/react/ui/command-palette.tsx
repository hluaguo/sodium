"use client"
import { useState, useRef } from "react"
import { Input } from "./input"
import { Button } from "./button"
import { matchCommands, paletteCommands, type PaletteCommand } from "@/lib/sodium-command-palette"
import "./command-palette.css"

function useBlockState<T>(initial: T | (() => T)) {
  const [value, set] = useState(initial)
  return [() => value, set] as const
}

export type { PaletteCommand }
export type CommandPaletteProps = {
  commands?: readonly PaletteCommand[]
  onExecute?: (command: PaletteCommand) => void
}

export function CommandPalette(props: CommandPaletteProps = {}) {
  const [query, setQuery] = useBlockState("")
  const [path, setPath] = useBlockState<PaletteCommand[]>([])
  const [recent, setRecent] = useBlockState<PaletteCommand[]>([])
  const [active, setActive] = useBlockState(0)
  const [executed, setExecuted] = useBlockState("")
  const search = useRef<HTMLInputElement>(null)
  const current = () => path().at(-1)
  const visible = () => matchCommands(current()?.children ?? props.commands ?? paletteCommands, query())
  const groups = () => [...new Set(visible().map(command => command.group))]
  const ordered = () => groups().flatMap(group => visible().filter(command => command.group === group))

  function resetSearch() {
    setQuery("")
    setActive(0)
    search.current?.focus()
  }
  function back() {
    setPath(old => old.slice(0, -1))
    resetSearch()
  }
  function execute(command: PaletteCommand) {
    if (command.children) {
      setPath(old => [...old, command])
      resetSearch()
      return
    }
    props.onExecute?.(command)
    setExecuted(command.label)
    setRecent(old => [command, ...old.filter(entry => entry.id !== command.id)].slice(0, 3))
    setPath([])
    resetSearch()
  }
  function navigate(event: KeyboardEvent) {
    if (event.isComposing) return
    if (event.key === "Escape" && current()) {
      event.preventDefault()
      back()
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      const count = ordered().length
      if (count) setActive(old => (Math.min(old, count - 1) + (event.key === "ArrowDown" ? 1 : -1) + count) % count)
    } else if (event.key === "Enter") {
      const command = ordered()[Math.min(active(), ordered().length - 1)]
      if (command) { event.preventDefault(); execute(command) }
    }
  }

  return <section data-slot="command-palette" aria-label="Command palette" onKeyDown={event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); search.current?.focus() }
  }}>
    <header data-cp-head="">
      <h2>Command palette</h2>
      <Button variant="ghost" size="sm" aria-label="Focus command search" onClick={() => search.current?.focus()}><kbd>⌘K</kbd></Button>
    </header>
    {current() && <nav data-cp-path="" aria-label="Command path">
      <Button variant="ghost" size="sm" onClick={back}>← Back</Button>
      <span>{path().map(command => command.label).join(" / ")}</span>
    </nav>}
    <Input ref={search} aria-label="Search commands" placeholder="Find a command…" value={query()} onValueChange={value => { setQuery(value); setActive(0) }} onKeyDown={event => navigate(event.nativeEvent)} />
    <div data-cp-list="">
      {groups().map(group => <div key={group} data-cp-group="">
        <h3>{group}</h3>
        {visible().filter(command => command.group === group).map(command => <Button key={command.id} variant="ghost" data-cp-command="" data-current={ordered()[active()]?.id === command.id ? "" : undefined} aria-label={command.label} onClick={() => execute(command)}>
            <span>{command.label}</span>
            {command.children ? <span aria-hidden="true">→</span> : command.keys ? <kbd>{command.keys}</kbd> : null}
          </Button>
        )}
      </div>)}
      {!visible().length && <p data-cp-muted="">No matching commands.</p>}
    </div>
    <footer data-cp-footer="">
      <div data-cp-recent="">
        <h3>Recent</h3>
        {recent().length ? <div data-cp-chips="">{recent().map(command => <Button key={command.id} size="sm" variant="secondary" aria-label={`Run again: ${command.label}`} onClick={() => execute(command)}>{command.label}</Button>)}</div> : <p data-cp-muted="">No recent commands.</p>}
      </div>
      <p role="status" data-cp-status="">{executed() ? `Executed: ${executed()}` : "↑ ↓ Navigate · ↵ Run"}</p>
    </footer>
  </section>
}
