export type ShortcutCategory = "Navigation" | "Editing" | "Agent"
export type Shortcut = { id: string; label: string; category: ShortcutCategory; keys: readonly string[] }
export const shortcuts: readonly Shortcut[] = [
  { id: "palette", label: "Open command palette", category: "Navigation", keys: ["⌘", "K"] },
  { id: "projects", label: "Go to projects", category: "Navigation", keys: ["G", "P"] },
  { id: "find", label: "Find in document", category: "Navigation", keys: ["⌘", "F"] },
  { id: "save", label: "Save document", category: "Editing", keys: ["⌘", "S"] },
  { id: "undo", label: "Undo change", category: "Editing", keys: ["⌘", "Z"] },
  { id: "comment", label: "Toggle comment", category: "Editing", keys: ["⌘", "/"] },
  { id: "ask", label: "Open assistant", category: "Agent", keys: ["⌘", "J"] },
  { id: "send", label: "Send request", category: "Agent", keys: ["⌘", "↵"] },
]
export function keycaps(event: Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey">): string[] {
  const modifiers = [
    event.metaKey || event.ctrlKey ? "⌘" : "",
    event.altKey ? "⌥" : "",
    event.shiftKey ? "⇧" : "",
  ].filter(Boolean)
  if (["Meta", "Control", "Alt", "Shift"].includes(event.key)) return modifiers
  return [
    ...modifiers,
    ({ Enter: "↵", " ": "Space", Escape: "Esc" } as Record<string, string>)[event.key] ??
      (event.key.length === 1 ? event.key.toUpperCase() : event.key),
  ]
}
