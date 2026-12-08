import { createSignal } from "solid-js"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"

function Example(props: { placeholder?: string; filter?: "fuzzy" | "contains" | "startsWith" } = {}) {
  const [last, setLast] = createSignal("No command run yet")
  return (
    <div style={{ width: "23rem", "max-width": "100%", "min-width": 0, display: "grid", gap: "0.5rem" }}>
      <Command
        style={{ "min-height": "calc(var(--sd-control-lg) + 16rem + 2px)", "align-content": "start" }}
        filter={props.filter ?? "fuzzy"}
        onAction={(value) => setLast(`Ran ${value}`)}
      >
        <CommandInput aria-label="Project commands" placeholder={props.placeholder ?? "Find an action…"} />
        <CommandEmpty>No matching commands.</CommandEmpty>
        <CommandList>
          <CommandGroup>
            <CommandGroupLabel>Project</CommandGroupLabel>
            <CommandItem value="new-project">
              New project <CommandShortcut>⌘ N</CommandShortcut>
            </CommandItem>
            <CommandItem value="search-files">
              Search files <CommandShortcut>⌘ P</CommandShortcut>
            </CommandItem>
            <CommandItem value="recent-runs">
              Recent runs <CommandShortcut>⌘ R</CommandShortcut>
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup>
            <CommandGroupLabel>Workspace</CommandGroupLabel>
            <CommandItem value="settings">Settings</CommandItem>
            <CommandItem value="archive" disabled>
              Archive workspace
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
      <span style={{ color: "var(--sd-muted-fg)", "font-size": "var(--sd-text-xs)" }} aria-live="polite">
        {last()}
      </span>
    </div>
  )
}

export { Example }
