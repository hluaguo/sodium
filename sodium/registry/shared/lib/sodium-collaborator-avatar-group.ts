export type CollaboratorAvatar = {
  id: string
  name: string
  initials?: string
  src?: string
  presence: "online" | "away" | "offline"
}

export type CollaboratorGroupOptions<Face> = {
  renderAvatar?: (person: CollaboratorAvatar, initials: string) => Face
  label?: string
  collaborators: readonly CollaboratorAvatar[]
  maxVisible?: number
  value?: string | null
  onValueChange?: (id: string | null) => void
}

export const overflowLabel = (count: number) => `Show ${count} more collaborator${count === 1 ? "" : "s"}`

export const presenceLabels = { online: "Online", away: "Away", offline: "Offline" } as const

export const collaboratorInitials = (person: CollaboratorAvatar) =>
  person.initials ??
  person.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0] ?? "")
    .join("")
    .toUpperCase()
