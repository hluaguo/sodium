export type PaletteCommand = {
  id: string
  label: string
  group: string
  keys?: string
  children?: readonly PaletteCommand[]
}

export const paletteCommands: readonly PaletteCommand[] = [
  { id: "project", label: "Go to projects", group: "Navigate", keys: "G P" },
  { id: "inbox", label: "Open inbox", group: "Navigate", keys: "G I" },
  { id: "new", label: "Create document", group: "Actions", keys: "N" },
  { id: "theme", label: "Switch theme", group: "Actions", children: [
    { id: "light", label: "Light theme", group: "Appearance" },
    { id: "dark", label: "Dark theme", group: "Appearance" },
    { id: "system", label: "System theme", group: "Appearance" },
  ] },
]

export function matchCommands(commands: readonly PaletteCommand[], query: string) {
  const term = query.trim().toLowerCase()
  return commands.filter(command => [command.label, command.group, command.keys].join(" ").toLowerCase().includes(term))
}

export function commandIcon(command: PaletteCommand): string {
  switch (command.id) {
    case "project": return "M2 5V3h5l2 2h5v8H2Z"
    case "inbox": return "M2 3h12v10H2Zm0 6h4l1 2h2l1-2h4"
    case "new": return "M3 2h7l3 3v9H3Zm5 5v5m-2.5-2.5h5"
    case "theme": return "M8 2a6 6 0 1 0 0 12V2Z"
    case "light": return "M8 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm0-3v1m0 10v1M2 8h1m10 0h1M3.75 3.75l.75.75m7 7 .75.75m0-8.5-.75.75m-7 7-.75.75"
    case "dark": return "M13 10A6 6 0 1 1 6 3a5 5 0 0 0 7 7Z"
    case "system": return "M2 3h12v8H2Zm6 8v3m-3 0h6"
    default: return command.children ? "M3 3h10v10H3Zm3 3h4M6 8h4m-4 2h4" : "m5 4-4 4 4 4m6-8 4 4-4 4"
  }
}
