export type TeamRole = "owner" | "admin" | "member" | "viewer"
export type InviteRole = Exclude<TeamRole, "owner">
export type TeamMember = { id: string; name: string; email: string; role: TeamRole; lastActive: string }
export type TeamInvite = { id: string; email: string; role: InviteRole; sent: string }

export const teamRoles: { value: InviteRole; label: string }[] = [
  { value: "admin", label: "Admin" },
  { value: "member", label: "Member" },
  { value: "viewer", label: "Viewer" },
]

export const teamMembers: TeamMember[] = [
  { id: "ada", name: "Ada Lovelace", email: "ada@example.com", role: "owner", lastActive: "Active now" },
  { id: "grace", name: "Grace Hopper", email: "grace@example.com", role: "admin", lastActive: "2 hours ago" },
  { id: "alan", name: "Alan Turing", email: "alan@example.com", role: "member", lastActive: "Yesterday" },
  { id: "katherine", name: "Katherine Johnson", email: "katherine@example.com", role: "viewer", lastActive: "Mar 3" },
]

export const teamInvites: TeamInvite[] = [
  { id: "edsger", email: "edsger@example.com", role: "member", sent: "Sent 2 days ago" },
]

export function roleLabel(role: TeamRole) {
  return role === "owner" ? "Owner" : (teamRoles.find((option) => option.value === role)?.label ?? role)
}

export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  return ((words[0]?.[0] ?? "") + (words.length > 1 ? words.at(-1)![0] : (words[0]?.[1] ?? ""))).toUpperCase()
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function inviteProblem(
  email: string,
  members: readonly TeamMember[],
  invites: readonly TeamInvite[],
  seats: number,
): string | undefined {
  const address = email.trim().toLowerCase()
  if (!emailPattern.test(address)) return "Enter a valid email address."
  if (members.some((member) => member.email.toLowerCase() === address)) return "They're already on the team."
  if (invites.some((invite) => invite.email.toLowerCase() === address)) return "They already have an invite."
  if (members.length + invites.length >= seats) return "Every seat is taken. Remove someone or add seats."
  return undefined
}
