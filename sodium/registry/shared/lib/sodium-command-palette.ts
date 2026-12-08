/**
 * Commands for the Command Palette block. The shape matches ui-sdk's
 * `CommandData`, so the list can be passed straight to `Command`'s `items`.
 */
export type PaletteCommand = {
  value: string
  label: string
  /** SVG path data for a 16 × 16 icon drawn with a 1.5px stroke. */
  icon?: string
  /** More words the search matches. */
  keywords?: string[]
  /** A key hint shown at the end of the row, like "G P". Display only. */
  keys?: string
  disabled?: boolean
  /** Commands on a page of their own. Choosing this command opens the page. */
  items?: PaletteCommand[]
}
export type PaletteGroup = { type: "group"; label: string; items: PaletteCommand[] }
export type PaletteEntry = PaletteCommand | PaletteGroup | { type: "separator" }

export const paletteCommands: PaletteEntry[] = [
  {
    type: "group",
    label: "Navigate",
    items: [
      { value: "projects", label: "Go to projects", keys: "G P", icon: "M2 5V3h5l2 2h5v8H2Z" },
      {
        value: "inbox",
        label: "Open inbox",
        keys: "G I",
        keywords: ["mail", "messages"],
        icon: "M2 3h12v10H2Zm0 6h4l1 2h2l1-2h4",
      },
    ],
  },
  {
    type: "group",
    label: "Actions",
    items: [
      {
        value: "new-document",
        label: "Create document",
        keys: "N",
        keywords: ["new", "file", "page"],
        icon: "M3 2h7l3 3v9H3Zm5 5v5m-2.5-2.5h5",
      },
      {
        value: "invite",
        label: "Invite teammate",
        keys: "I",
        keywords: ["member", "people"],
        icon: "M6 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm-4 6c0-2.2 1.8-4 4-4s4 1.8 4 4m3-8v4m-2-2h4",
      },
      {
        value: "theme",
        label: "Switch theme",
        keywords: ["appearance", "dark", "light"],
        icon: "M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2Zm0 0v12",
        items: [
          {
            value: "light",
            label: "Light theme",
            icon: "M8 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm0-3v1m0 10v1M2 8h1m10 0h1M3.75 3.75l.75.75m7 7 .75.75m0-8.5-.75.75m-7 7-.75.75",
          },
          { value: "dark", label: "Dark theme", icon: "M13 10A6 6 0 1 1 6 3a5 5 0 0 0 7 7Z" },
          { value: "system", label: "System theme", icon: "M2 3h12v8H2Zm6 8v3m-3 0h6" },
        ],
      },
    ],
  },
]

export function isPaletteCommand(entry: PaletteEntry): entry is PaletteCommand {
  return !("type" in entry)
}

/** Finds a command by value in groups and pages. */
export function findPaletteCommand(entries: readonly PaletteEntry[], value: string): PaletteCommand | undefined {
  for (const entry of entries) {
    if ("type" in entry) {
      if (entry.type === "group") {
        const found = findPaletteCommand(entry.items, value)
        if (found) return found
      }
      continue
    }
    if (entry.value === value) return entry
    if (entry.items) {
      const found = findPaletteCommand(entry.items, value)
      if (found) return found
    }
  }
  return undefined
}

/** The most recent commands first, without repeats. */
export function pushRecent(recent: readonly PaletteCommand[], command: PaletteCommand, limit = 3): PaletteCommand[] {
  return [command, ...recent.filter((other) => other.value !== command.value)].slice(0, limit)
}

/**
 * The first page while the search is empty: recent commands in their own
 * group, then everything else. Recent commands leave their usual group so
 * every value stays unique.
 */
export function withRecent(
  entries: readonly PaletteEntry[],
  recent: readonly PaletteCommand[],
  label = "Recent",
): PaletteEntry[] | undefined {
  if (!recent.length) return undefined
  const values = new Set(recent.map((command) => command.value))
  const rest = entries.flatMap((entry): PaletteEntry[] => {
    if (!("type" in entry)) return values.has(entry.value) ? [] : [entry]
    if (entry.type === "separator") return [entry]
    const items = entry.items.filter((command) => !values.has(command.value))
    return items.length ? [{ ...entry, items }] : []
  })
  return [{ type: "group", label, items: [...recent] }, ...rest]
}

/** A fallback icon: a chevron for pages, a prompt for commands. */
export function paletteIcon(command: PaletteCommand): string {
  return command.icon ?? (command.items ? "M3 3h10v10H3Zm3 3h4M6 8h4m-4 2h4" : "m5 4-4 4 4 4m6-8 4 4-4 4")
}
