import { createSignal, For, onSettled, Show } from "solid-js"
import { Button } from "./button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandItemText,
  CommandList,
  CommandSeparator,
  CommandShortcut,
  createCommandController,
} from "./command"
import {
  findPaletteCommand,
  paletteCommands,
  paletteIcon,
  pushRecent,
  withRecent,
  type PaletteCommand,
  type PaletteEntry,
  type PaletteGroup,
} from "@/lib/sodium-command-palette"
import "./command-palette.css"

export type { PaletteCommand, PaletteEntry, PaletteGroup }
export type CommandPaletteProps = {
  commands?: PaletteEntry[]
  onExecute?: (command: PaletteCommand) => void
}

export function CommandPalette(props: CommandPaletteProps = {}) {
  const palette = createCommandController()
  const [pages, setPages] = createSignal<string[]>([])
  const [recent, setRecent] = createSignal<PaletteCommand[]>([])
  const [highlighted, setHighlighted] = createSignal<string | null>(null)
  const [ran, setRan] = createSignal("")
  const commands = () => props.commands ?? paletteCommands
  const find = (value: string | null | undefined) => (value == null ? undefined : findPaletteCommand(commands(), value))
  const page = () => find(pages().at(-1))
  const action = () => {
    const command = find(highlighted())
    return command ? (command.items ? "Open" : "Run") : ""
  }

  // The first highlight comes with the list, before any change to report.
  onSettled(() => {
    setHighlighted(palette.getValue() ?? null)
  })

  function execute(value: string) {
    const command = find(value)
    if (!command) return
    props.onExecute?.(command)
    setRan(command.label)
    setRecent((old) => pushRecent(old, command))
    palette.setQuery("")
    if (pages().length) palette.setPages([])
  }

  return (
    <section data-slot="command-palette" aria-label="Command palette">
      <Command
        controller={palette}
        items={commands()}
        emptyItems={withRecent(commands(), recent())}
        pages={pages()}
        onPagesChange={setPages}
        onValueChange={(value) => setHighlighted(value)}
        onAction={execute}
      >
        <div data-cp-search="">
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m10.5 10.5 3.5 3.5M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z" />
          </svg>
          <CommandInput aria-label="Search commands" placeholder="Find a command…" />
        </div>
        <div data-cp-scene="">
          <div data-cp-pane={pages().join("/") || "root"}>
            <Show when={page()}>
              {(current) => (
                <nav data-cp-path="" aria-label="Command path">
                  <Button variant="ghost" size="sm" onClick={() => palette.pop()}>
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m10 4-4 4 4 4" />
                    </svg>
                    Back
                  </Button>
                  <span>{current().label}</span>
                </nav>
              )}
            </Show>
            <CommandEmpty>No matching commands.</CommandEmpty>
            <CommandList>{(state) => <Entries items={state.items as PaletteEntry[]} />}</CommandList>
          </div>
        </div>
        <footer data-cp-footer="">
          <p role="status" data-cp-status="">
            {ran() ? `Ran ${ran()}` : null}
          </p>
          <Show when={action()}>
            {(label) => (
              <span data-cp-action="" aria-hidden="true">
                {label()}
                <kbd>↵</kbd>
              </span>
            )}
          </Show>
        </footer>
      </Command>
    </section>
  )
}

function Entries(props: { items: readonly PaletteEntry[] }) {
  return (
    <For each={props.items}>
      {(entry) =>
        "type" in entry ? (
          entry.type === "group" ? (
            <CommandGroup>
              <CommandGroupLabel>{entry.label}</CommandGroupLabel>
              <Entries items={entry.items} />
            </CommandGroup>
          ) : (
            <CommandSeparator />
          )
        ) : (
          <CommandItem value={entry.value} label={entry.label} disabled={entry.disabled}>
            <CommandItemIcon>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d={paletteIcon(entry)} />
              </svg>
            </CommandItemIcon>
            <CommandItemText>{entry.label}</CommandItemText>
            {entry.items ? (
              <svg
                data-cp-chevron=""
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="m6 4 4 4-4 4" />
              </svg>
            ) : entry.keys ? (
              <CommandShortcut>{entry.keys}</CommandShortcut>
            ) : null}
          </CommandItem>
        )
      }
    </For>
  )
}
