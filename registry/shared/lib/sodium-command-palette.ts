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
