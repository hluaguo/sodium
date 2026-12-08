export type MorphBarItem = { id: string; label: string; detail?: string }
export type MorphBarAction = "tag" | "archive" | "share"
export type MorphBarMode = "summary" | "actions" | MorphBarAction
export const morphActions: MorphBarAction[] = ["tag", "archive", "share"]

export function morphActionLabel(action: MorphBarAction) {
  return action[0].toUpperCase() + action.slice(1)
}
