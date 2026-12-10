import { createSignal, createUniqueId, For, Show } from "solid-js"
import { Avatar, AvatarFallback } from "./avatar"
import { Button } from "./button"
import { Field, FieldError, FieldLabel } from "./field"
import { Input } from "./input"
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "./select"
import { Switch } from "./switch"
import {
  emptyProfile,
  deleteWord,
  deviceIcons,
  graceDays,
  initials,
  profileProblems,
  sameProfile,
  timeZones,
  type AccountProfile,
  type AccountSession,
  type DeletionState,
} from "@/lib/sodium-account-settings"
import { flipPresence } from "@/lib/sodium-flip"
import { createPendingAction } from "@/lib/sodium-pending-action"
import "./account-settings.css"

export type { AccountProfile, AccountSession }
export type AccountSettingsProps = {
  profile?: AccountProfile
  /** Whether two-factor authentication starts on. */
  twoFactor?: boolean
  sessions?: AccountSession[]
  onSaveProfile?: (profile: AccountProfile) => unknown
  onTwoFactorChange?: (enabled: boolean) => unknown
  onSignOut?: (sessions: AccountSession[]) => unknown
  /** Schedules the deletion after the person types the confirmation word. */
  onDelete?: () => unknown
  /** Cancels a scheduled deletion. */
  onKeep?: () => unknown
}

export function AccountSettings(props: AccountSettingsProps = {}) {
  const hint = createUniqueId()
  const [stored, setStored] = createSignal<AccountProfile>()
  const [draft, setDraft] = createSignal<Partial<AccountProfile>>({})
  const [check, setCheck] = createSignal(false)
  const [note, setNote] = createSignal("")
  const [twoFactorOn, setTwoFactorOn] = createSignal<boolean>()
  const [signedOut, setSignedOut] = createSignal<string[]>([])
  const [deletion, setDeletion] = createSignal<DeletionState>("idle")
  const [typed, setTyped] = createSignal("")
  const [failure, setFailure] = createSignal("")
  const [pending, setPending] = createSignal(false)
  const runAction = createPendingAction(setPending, setFailure)
  const [status, setStatus] = createSignal("")
  let root!: HTMLElement
  let nameField: HTMLInputElement | undefined
  let emailField: HTMLInputElement | undefined
  const saved = () => stored() ?? props.profile ?? emptyProfile
  const profile = (): AccountProfile => ({ ...saved(), ...draft() })
  const dirty = () => !sameProfile(profile(), saved())
  const problems = () => (check() ? profileProblems(profile()) : {})
  const twoFactor = () => twoFactorOn() ?? props.twoFactor ?? false
  const sessions = () => (props.sessions ?? []).filter((session) => !signedOut().includes(session.id))
  const others = () => sessions().filter((session) => !session.current)
  const change = (update: () => void) =>
    flipPresence(root, "[data-as-item]", "data-as-item", () => {
      update()
      return true
    })
  const focusLater = (selector: string) =>
    requestAnimationFrame(() => root.querySelector<HTMLElement>(selector)?.focus())

  function edit(key: keyof AccountProfile, value: string) {
    setDraft((old) => ({ ...old, [key]: value }))
    setNote("")
  }
  function save() {
    const handle = props.onSaveProfile
    if (!handle) return
    setCheck(true)
    const next = profile()
    const found = profileProblems(next)
    if (found.name) return nameField?.focus()
    if (found.email) return emailField?.focus()
    return runAction(async () => {
      await handle(next)
      setStored(next)
      setDraft({})
      setCheck(false)
      setNote("Saved.")
    })
  }
  function toggleTwoFactor(on: boolean) {
    const handle = props.onTwoFactorChange
    if (!handle) return
    return runAction(async () => {
      await handle(on)
      setTwoFactorOn(on)
      setStatus(on ? "Two-factor authentication is on." : "Two-factor authentication is off.")
    })
  }
  function signOut(list: AccountSession[]) {
    const handle = props.onSignOut
    if (!handle) return
    return runAction(async () => {
      await handle(list)
      change(() => setSignedOut((old) => [...old, ...list.map((session) => session.id)]))
      setStatus(list.length === 1 ? `Signed out of ${list[0].device}.` : `Signed out of ${list.length} sessions.`)
    })
  }
  function startDelete() {
    change(() => setDeletion("confirming"))
    focusLater('[data-as-item="delete:confirming"] input')
  }
  function cancelDelete() {
    change(() => {
      setDeletion("idle")
      setTyped("")
    })
    focusLater('[data-as-item="delete:idle"] button')
  }
  function confirmDelete() {
    const handle = props.onDelete
    if (!handle) return
    return runAction(async () => {
      if (typed() !== deleteWord) return
      await handle()
      change(() => {
        setDeletion("scheduled")
        setTyped("")
      })
      setStatus(`Your account will be deleted in ${graceDays} days.`)
      focusLater('[data-as-item="delete:scheduled"] button')
    })
  }
  function keep() {
    const handle = props.onKeep
    if (!handle) return
    return runAction(async () => {
      await handle()
      change(() => setDeletion("idle"))
      setStatus("Your account won't be deleted.")
      focusLater('[data-as-item="delete:idle"] button')
    })
  }

  return (
    <section data-slot="account-settings" aria-label="Account settings" ref={root}>
      <h2>Account settings</h2>
      <div data-as-section="">
        <h3>Profile</h3>
        <div data-as-profile="">
          <Avatar size="lg">
            <AvatarFallback>{initials(saved().name)}</AvatarFallback>
          </Avatar>
          <form data-as-form="" novalidate onSubmit={(event) => event.preventDefault()}>
            <Field name="name" invalid={!!problems().name}>
              <FieldLabel>Name</FieldLabel>
              <Input
                disabled={pending() || !props.onSaveProfile}
                ref={nameField}
                autocomplete="name"
                value={profile().name}
                onValueChange={(value) => edit("name", value)}
              />
              <Show when={problems().name}>{(message) => <FieldError match>{message()}</FieldError>}</Show>
            </Field>
            <Field name="email" invalid={!!problems().email}>
              <FieldLabel>Email</FieldLabel>
              <Input
                disabled={pending() || !props.onSaveProfile}
                ref={emailField}
                type="email"
                autocomplete="email"
                value={profile().email}
                onValueChange={(value) => edit("email", value)}
              />
              <Show when={problems().email}>{(message) => <FieldError match>{message()}</FieldError>}</Show>
            </Field>
            <div data-as-zone="">
              <Select
                disabled={pending() || !props.onSaveProfile}
                items={timeZones}
                value={profile().timeZone}
                onValueChange={(value) => {
                  if (value) edit("timeZone", value)
                }}
              >
                <SelectLabel>Time zone</SelectLabel>
                <SelectTrigger />
                <SelectContent>
                  <For each={timeZones}>{(zone) => <SelectItem value={zone.value}>{zone.label}</SelectItem>}</For>
                </SelectContent>
              </Select>
            </div>
            <div data-as-actions="">
              <Button type="submit" disabled={pending() || !props.onSaveProfile || !dirty()} onClick={save}>
                Save changes
              </Button>
              <p data-as-note="" role="status">
                {note()}
              </p>
            </div>
          </form>
        </div>
      </div>
      <div data-as-section="">
        <h3>Security</h3>
        <div data-as-toggle="">
          <label data-as-label="">
            <span data-as-title="">Two-factor authentication</span>
            <Switch
              disabled={pending() || !props.onTwoFactorChange}
              checked={twoFactor()}
              aria-describedby={hint}
              onCheckedChange={(checked) => toggleTwoFactor(checked)}
            />
          </label>
          <p data-as-hint="" id={hint}>
            Ask for a code from your authenticator app each time you sign in.
          </p>
        </div>
        <h4>Sessions</h4>
        <div data-as-sessions="" role="list" aria-label="Sessions">
          <For each={sessions()}>
            {(session) => (
              <div data-as-item={`session:${session.id}`} data-as-session="" role="listitem">
                <svg
                  data-as-icon=""
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <For each={deviceIcons[session.kind]}>{(path) => <path d={path} />}</For>
                </svg>
                <div data-as-device="">
                  <strong>{session.device}</strong>
                  <span>
                    {session.location} · {session.lastActive}
                  </span>
                </div>
                <Show when={!session.current} fallback={<span data-as-current="">This device</span>}>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending() || !props.onSignOut}
                    data-as-signout=""
                    aria-label={`Sign out of ${session.device}`}
                    onClick={() => signOut([session])}
                  >
                    Sign out
                  </Button>
                </Show>
              </div>
            )}
          </For>
        </div>
        <Show when={others().length > 1}>
          <Button
            variant="outline"
            size="sm"
            disabled={pending() || !props.onSignOut}
            data-as-item="sign-out-others"
            onClick={() => signOut(others())}
          >
            Sign out of other sessions
          </Button>
        </Show>
      </div>
      <div data-as-section="">
        <h3>Delete account</h3>
        <Show when={deletion() === "idle"}>
          <div data-as-item="delete:idle" data-as-row="">
            <p>Delete your account and everything in it. You have {graceDays} days to change your mind.</p>
            <Button variant="outline" disabled={pending() || !props.onDelete} onClick={startDelete}>
              Delete account
            </Button>
          </div>
        </Show>
        <Show when={deletion() === "confirming"}>
          <form
            data-as-item="delete:confirming"
            data-as-confirm=""
            novalidate
            onSubmit={(event) => event.preventDefault()}
          >
            <Field name="confirm-delete">
              <FieldLabel>Type {deleteWord} to confirm</FieldLabel>
              <Input
                autocomplete="off"
                spellcheck={false}
                disabled={pending()}
                value={typed()}
                onValueChange={(value) => setTyped(value)}
              />
            </Field>
            <Button
              type="submit"
              variant="danger"
              disabled={pending() || !props.onDelete || typed() !== deleteWord}
              onClick={confirmDelete}
            >
              Delete account
            </Button>
            <Button variant="ghost" disabled={pending()} onClick={cancelDelete}>
              Cancel
            </Button>
          </form>
        </Show>
        <Show when={deletion() === "scheduled"}>
          <div data-as-item="delete:scheduled" data-as-row="">
            <p>Your account will be deleted in {graceDays} days.</p>
            <Button variant="outline" disabled={pending() || !props.onKeep} onClick={keep}>
              Keep account
            </Button>
          </div>
        </Show>
      </div>
      <p data-as-announce="" role="status">
        {status()}
      </p>
      <Show when={failure()}>{(message) => <p role="alert">{message()}</p>}</Show>
    </section>
  )
}
