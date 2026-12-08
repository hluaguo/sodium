import { createSignal, For, Show } from "solid-js"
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

export function TeamMembers(props: TeamMembersProps = {}) {
  const [removed, setRemoved] = createSignal<string[]>([])
  const [roles, setRoles] = createSignal<Record<string, InviteRole>>({})
  const [added, setAdded] = createSignal<TeamInvite[]>([])
  const [revoked, setRevoked] = createSignal<string[]>([])
  const [resent, setResent] = createSignal<string[]>([])
  const [email, setEmail] = createSignal("")
  const [role, setRole] = createSignal<InviteRole>("member")
  const [check, setCheck] = createSignal(false)
  const [confirming, setConfirming] = createSignal("")
  const [status, setStatus] = createSignal("")
  let body!: HTMLDivElement
  let emailField: HTMLInputElement | undefined
  const members = () => (props.members ?? teamMembers).filter((member) => !removed().includes(member.id))
  const invites = () =>
    [...added(), ...(props.invites ?? teamInvites)].filter((invite) => !revoked().includes(invite.id))
  const seats = () => props.seats ?? 8
  const roleOf = (member: TeamMember): TeamRole => roles()[member.id] ?? member.role
  const error = () => (check() ? inviteProblem(email(), members(), invites(), seats()) : undefined)
  const change = (update: () => void) =>
    flipPresence(body, "[data-tm-item]", "data-tm-item", () => {
      update()
      return true
    })
  const focusLater = (selector: string) =>
    requestAnimationFrame(() => body.querySelector<HTMLElement>(selector)?.focus())

  async function invite() {
    setCheck(true)
    if (inviteProblem(email(), members(), invites(), seats())) return emailField?.focus()
    const next: TeamInvite = {
      id: `invite-${added().length + 1}`,
      email: email().trim().toLowerCase(),
      role: role(),
      sent: "Sent just now",
    }
    await props.onInvite?.(next)
    // Insert at full opacity without sliding the previous invite through the new row.
    setAdded((old) => [next, ...old])
    setEmail("")
    setCheck(false)
    setStatus(`Invited ${next.email} as ${roleLabel(next.role)}.`)
  }
  async function changeRole(member: TeamMember, next: InviteRole) {
    if (roleOf(member) === next) return
    await props.onRoleChange?.(member, next)
    setRoles((old) => ({ ...old, [member.id]: next }))
    setStatus(`${member.name} is now ${roleLabel(next)}.`)
  }
  async function remove(member: TeamMember) {
    await props.onRemove?.(member)
    change(() => {
      setRemoved((old) => [...old, member.id])
      setConfirming("")
    })
    setStatus(`Removed ${member.name}.`)
  }
  async function resend(invite: TeamInvite) {
    await props.onResend?.(invite)
    setResent((old) => [...old, invite.id])
    setStatus(`Sent another invite to ${invite.email}.`)
  }
  async function revoke(invite: TeamInvite) {
    await props.onRevokeInvite?.(invite)
    change(() => setRevoked((old) => [...old, invite.id]))
    setStatus(`Revoked the invite to ${invite.email}.`)
  }

  return (
    <section data-slot="team-members" aria-label="Team members">
      <header data-tm-head="">
        <h2>Team</h2>
        <span>
          {members().length + invites().length} of {seats()} seats
        </span>
      </header>
      <form data-tm-invite="" novalidate onSubmit={(event) => event.preventDefault()}>
        <Field name="invite-email" invalid={!!error()}>
          <FieldLabel>Email address</FieldLabel>
          <Input
            ref={emailField}
            type="email"
            autocomplete="off"
            placeholder="name@example.com"
            value={email()}
            onValueChange={(value) => setEmail(value)}
          />
          <Show when={error()}>{(message) => <FieldError match>{message()}</FieldError>}</Show>
        </Field>
        <div data-tm-pick="">
          <Select
            items={teamRoles}
            value={role()}
            onValueChange={(value) => {
              if (value) setRole(value as InviteRole)
            }}
          >
            <SelectLabel>Invite as</SelectLabel>
            <SelectTrigger />
            <SelectContent>
              <For each={teamRoles}>{(option) => <SelectItem value={option.value}>{option.label}</SelectItem>}</For>
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" onClick={invite}>
          Send invite
        </Button>
      </form>
      <div data-tm-body="" ref={body}>
        <div role="list" aria-label="Members">
          <For each={members()}>
            {(member) => (
              <div data-tm-item={`member:${member.id}`} data-tm-row="" role="listitem">
                <Avatar size="sm">
                  <AvatarFallback>{initials(member.name)}</AvatarFallback>
                </Avatar>
                <div data-tm-who="">
                  <strong>{member.name}</strong>
                  <span>{member.email}</span>
                </div>
                <span data-tm-active="">{member.lastActive}</span>
                <div data-tm-controls="">
                  <Show
                    when={confirming() !== member.id}
                    fallback={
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
                    }
                  >
                    <Show when={member.role !== "owner"} fallback={<span data-tm-owner="">Owner</span>}>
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
                            <For each={teamRoles}>
                              {(option) => <SelectItem value={option.value}>{option.label}</SelectItem>}
                            </For>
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
                          stroke-width="1.5"
                          stroke-linecap="round"
                          aria-hidden="true"
                        >
                          <path d="m4.5 4.5 7 7m0-7-7 7" />
                        </svg>
                      </Button>
                    </Show>
                  </Show>
                </div>
              </div>
            )}
          </For>
        </div>
        <Show when={invites().length}>
          <h3 data-tm-item="invites">Pending invites</h3>
        </Show>
        <div role="list" aria-label="Pending invites">
          <For each={invites()}>
            {(invite) => (
              <div data-tm-item={`invite:${invite.id}`} data-tm-row="" data-tm-pending="" role="listitem">
                <Avatar size="sm">
                  <AvatarFallback>{initials(invite.email.split("@")[0])}</AvatarFallback>
                </Avatar>
                <div data-tm-who="">
                  <strong>{invite.email}</strong>
                  <span>
                    {roleLabel(invite.role)} · {resent().includes(invite.id) ? "Sent just now" : invite.sent}
                  </span>
                </div>
                <div data-tm-controls="" data-tm-intent="">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Resend invite to ${invite.email}`}
                    disabled={resent().includes(invite.id)}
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
            )}
          </For>
        </div>
      </div>
      <p data-tm-announce="" role="status">
        {status()}
      </p>
    </section>
  )
}
