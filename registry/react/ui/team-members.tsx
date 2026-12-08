"use client"
import { useRef, useState } from "react"
import { Avatar, AvatarFallback } from "./avatar"
import { Button } from "./button"
import { Field, FieldError, FieldLabel } from "./field"
import { Input } from "./input"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "./select"
import {
  initials,
  inviteProblem,
  roleLabel,
  teamInvites,
  teamMembers,
  teamRoles,
  type InviteRole,
  type TeamInvite,
  type TeamMember,
  type TeamRole,
} from "@/lib/sodium-team-members"
import { flipPresence } from "@/lib/sodium-flip"
import "./team-members.css"

export type { InviteRole, TeamInvite, TeamMember, TeamRole }
export type TeamMembersProps = {
  members?: TeamMember[]
  invites?: TeamInvite[]
  /** Seats on the plan. Members and pending invites both take one. */
  seats?: number
  onInvite?: (invite: TeamInvite) => unknown
  onRoleChange?: (member: TeamMember, role: InviteRole) => unknown
  onRemove?: (member: TeamMember) => unknown
  onResend?: (invite: TeamInvite) => unknown
  onRevokeInvite?: (invite: TeamInvite) => unknown
}

export function TeamMembers({
  members: initialMembers = teamMembers,
  invites: initialInvites = teamInvites,
  seats = 8,
  onInvite,
  onRoleChange,
  onRemove,
  onResend,
  onRevokeInvite,
}: TeamMembersProps = {}) {
  const [removed, setRemoved] = useState<string[]>([])
  const [roles, setRoles] = useState<Record<string, InviteRole>>({})
  const [added, setAdded] = useState<TeamInvite[]>([])
  const [revoked, setRevoked] = useState<string[]>([])
  const [resent, setResent] = useState<string[]>([])
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<InviteRole>("member")
  const [check, setCheck] = useState(false)
  const [confirming, setConfirming] = useState("")
  const [status, setStatus] = useState("")
  const body = useRef<HTMLDivElement>(null)
  const emailField = useRef<HTMLInputElement>(null)
  const members = initialMembers.filter((member) => !removed.includes(member.id))
  const invites = [...added, ...initialInvites].filter((invite) => !revoked.includes(invite.id))
  const roleOf = (member: TeamMember): TeamRole => roles[member.id] ?? member.role
  const error = check ? inviteProblem(email, members, invites, seats) : undefined
  const change = (update: () => void) =>
    flipPresence(body.current, "[data-tm-item]", "data-tm-item", () => {
      update()
      return true
    })
  const focusLater = (selector: string) =>
    requestAnimationFrame(() => body.current?.querySelector<HTMLElement>(selector)?.focus())

  async function invite() {
    setCheck(true)
    if (inviteProblem(email, members, invites, seats)) return emailField.current?.focus()
    const next: TeamInvite = {
      id: `invite-${added.length + 1}`,
      email: email.trim().toLowerCase(),
      role,
      sent: "Sent just now",
    }
    await onInvite?.(next)
    // Insert at full opacity without sliding the previous invite through the new row.
    setAdded((old) => [next, ...old])
    setEmail("")
    setCheck(false)
    setStatus(`Invited ${next.email} as ${roleLabel(next.role)}.`)
  }
  async function changeRole(member: TeamMember, next: InviteRole) {
    if (roleOf(member) === next) return
    await onRoleChange?.(member, next)
    setRoles((old) => ({ ...old, [member.id]: next }))
    setStatus(`${member.name} is now ${roleLabel(next)}.`)
  }
  async function remove(member: TeamMember) {
    await onRemove?.(member)
    change(() => {
      setRemoved((old) => [...old, member.id])
      setConfirming("")
    })
    setStatus(`Removed ${member.name}.`)
  }
  async function resend(invite: TeamInvite) {
    await onResend?.(invite)
    setResent((old) => [...old, invite.id])
    setStatus(`Sent another invite to ${invite.email}.`)
  }
  async function revoke(invite: TeamInvite) {
    await onRevokeInvite?.(invite)
    change(() => setRevoked((old) => [...old, invite.id]))
    setStatus(`Revoked the invite to ${invite.email}.`)
  }

  return (
    <section data-slot="team-members" aria-label="Team members">
      <header data-tm-head="">
        <h2>Team</h2>
        <span>
          {members.length + invites.length} of {seats} seats
        </span>
      </header>
      <form data-tm-invite="" noValidate onSubmit={(event) => event.preventDefault()}>
        <Field name="invite-email" invalid={!!error}>
          <FieldLabel>Email address</FieldLabel>
          <Input
            ref={emailField}
            type="email"
            autoComplete="off"
            placeholder="name@example.com"
            value={email}
            onValueChange={(value) => setEmail(value)}
          />
          {error && <FieldError match>{error}</FieldError>}
        </Field>
        <div data-tm-pick="">
          <Select
            items={teamRoles}
            value={role}
            onValueChange={(value) => {
              if (value) setRole(value as InviteRole)
            }}
          >
            <SelectLabel>Invite as</SelectLabel>
            <SelectTrigger />
            <SelectContent>
              {teamRoles.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" onClick={invite}>
          Send invite
        </Button>
      </form>
      <div data-tm-body="" ref={body}>
        <div role="list" aria-label="Members">
          {members.map((member) => (
            <div key={member.id} data-tm-item={`member:${member.id}`} data-tm-row="" role="listitem">
              <Avatar size="sm">
                <AvatarFallback>{initials(member.name)}</AvatarFallback>
              </Avatar>
              <div data-tm-who="">
                <strong>{member.name}</strong>
                <span>{member.email}</span>
              </div>
              <span data-tm-active="">{member.lastActive}</span>
              <div data-tm-controls="">
                {confirming === member.id ? (
                  <div data-tm-confirm="" role="group" aria-label={`Remove ${member.name}?`}>
                    <Button
                      variant="danger"
                      size="sm"
                      aria-label={`Remove ${member.name} now`}
                      onClick={() => remove(member)}
                    >
                      Remove
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Keep ${member.name}`}
                      onClick={() => {
                        setConfirming("")
                        focusLater(`[data-tm-item="member:${member.id}"] [data-tm-remove]`)
                      }}
                    >
                      Keep
                    </Button>
                  </div>
                ) : member.role === "owner" ? (
                  <span data-tm-owner="">Owner</span>
                ) : (
                  <>
                    <div data-tm-role="">
                      <Select
                        items={teamRoles}
                        value={roleOf(member)}
                        onValueChange={(value) => {
                          if (value) void changeRole(member, value as InviteRole)
                        }}
                      >
                        <SelectLabel data-tm-hidden="">{`Role for ${member.name}`}</SelectLabel>
                        <SelectTrigger />
                        <SelectContent>
                          {teamRoles.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      data-tm-remove=""
                      aria-label={`Remove ${member.name}`}
                      onClick={() => {
                        setConfirming(member.id)
                        focusLater(`[data-tm-item="member:${member.id}"] [data-tm-confirm] [data-variant="danger"]`)
                      }}
                    >
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <path d="m4.5 4.5 7 7m0-7-7 7" />
                      </svg>
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
        {invites.length > 0 && <h3 data-tm-item="invites">Pending invites</h3>}
        <div role="list" aria-label="Pending invites">
          {invites.map((invite) => (
            <div key={invite.id} data-tm-item={`invite:${invite.id}`} data-tm-row="" data-tm-pending="" role="listitem">
              <Avatar size="sm">
                <AvatarFallback>{initials(invite.email.split("@")[0])}</AvatarFallback>
              </Avatar>
              <div data-tm-who="">
                <strong>{invite.email}</strong>
                <span>
                  {roleLabel(invite.role)} · {resent.includes(invite.id) ? "Sent just now" : invite.sent}
                </span>
              </div>
              <div data-tm-controls="" data-tm-intent="">
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Resend invite to ${invite.email}`}
                  disabled={resent.includes(invite.id)}
                  onClick={() => resend(invite)}
                >
                  Resend
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Revoke invite to ${invite.email}`}
                  onClick={() => revoke(invite)}
                >
                  Revoke
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <p data-tm-announce="" role="status">
        {status}
      </p>
    </section>
  )
}
