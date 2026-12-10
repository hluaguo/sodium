"use client"
import { useId, useRef, useState } from "react"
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

export function AccountSettings({
  profile: initialProfile = emptyProfile,
  twoFactor: initialTwoFactor = false,
  sessions: initialSessions = [],
  onSaveProfile,
  onTwoFactorChange,
  onSignOut,
  onDelete,
  onKeep,
}: AccountSettingsProps = {}) {
  const hint = useId()
  const [stored, setStored] = useState<AccountProfile>()
  const [draft, setDraft] = useState<Partial<AccountProfile>>({})
  const [check, setCheck] = useState(false)
  const [note, setNote] = useState("")
  const [twoFactorOn, setTwoFactorOn] = useState<boolean>()
  const [signedOut, setSignedOut] = useState<string[]>([])
  const [deletion, setDeletion] = useState<DeletionState>("idle")
  const [typed, setTyped] = useState("")
  const [failure, setFailure] = useState("")
  const [pending, setPending] = useState(false)
  const [runAction] = useState(() => createPendingAction(setPending, setFailure))
  const [status, setStatus] = useState("")
  const root = useRef<HTMLElement>(null)
  const nameField = useRef<HTMLInputElement>(null)
  const emailField = useRef<HTMLInputElement>(null)
  const saved = stored ?? initialProfile
  const profile: AccountProfile = { ...saved, ...draft }
  const dirty = !sameProfile(profile, saved)
  const problems = check ? profileProblems(profile) : {}
  const twoFactor = twoFactorOn ?? initialTwoFactor
  const sessions = initialSessions.filter((session) => !signedOut.includes(session.id))
  const others = sessions.filter((session) => !session.current)
  const change = (update: () => void) =>
    flipPresence(root.current, "[data-as-item]", "data-as-item", () => {
      update()
      return true
    })
  const focusLater = (selector: string) =>
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(selector)?.focus())

  function edit(key: keyof AccountProfile, value: string) {
    setDraft((old) => ({ ...old, [key]: value }))
    setNote("")
  }
  function save() {
    const handle = onSaveProfile
    if (!handle) return
    setCheck(true)
    const found = profileProblems(profile)
    if (found.name) return nameField.current?.focus()
    if (found.email) return emailField.current?.focus()
    return runAction(async () => {
      await handle(profile)
      setStored(profile)
      setDraft({})
      setCheck(false)
      setNote("Saved.")
    })
  }
  function toggleTwoFactor(on: boolean) {
    const handle = onTwoFactorChange
    if (!handle) return
    return runAction(async () => {
      await handle(on)
      setTwoFactorOn(on)
      setStatus(on ? "Two-factor authentication is on." : "Two-factor authentication is off.")
    })
  }
  function signOut(list: AccountSession[]) {
    const handle = onSignOut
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
    const handle = onDelete
    if (!handle) return
    return runAction(async () => {
      if (typed !== deleteWord) return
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
    const handle = onKeep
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
            <AvatarFallback>{initials(saved.name)}</AvatarFallback>
          </Avatar>
          <form data-as-form="" noValidate onSubmit={(event) => event.preventDefault()}>
            <Field name="name" invalid={!!problems.name}>
              <FieldLabel>Name</FieldLabel>
              <Input
                disabled={pending || !onSaveProfile}
                ref={nameField}
                autoComplete="name"
                value={profile.name}
                onValueChange={(value) => edit("name", value)}
              />
              {problems.name && <FieldError match>{problems.name}</FieldError>}
            </Field>
            <Field name="email" invalid={!!problems.email}>
              <FieldLabel>Email</FieldLabel>
              <Input
                disabled={pending || !onSaveProfile}
                ref={emailField}
                type="email"
                autoComplete="email"
                value={profile.email}
                onValueChange={(value) => edit("email", value)}
              />
              {problems.email && <FieldError match>{problems.email}</FieldError>}
            </Field>
            <div data-as-zone="">
              <Select
                disabled={pending || !onSaveProfile}
                items={timeZones}
                value={profile.timeZone}
                onValueChange={(value) => {
                  if (value) edit("timeZone", value)
                }}
              >
                <SelectLabel>Time zone</SelectLabel>
                <SelectTrigger />
                <SelectContent>
                  {timeZones.map((zone) => (
                    <SelectItem key={zone.value} value={zone.value}>
                      {zone.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div data-as-actions="">
              <Button type="submit" disabled={pending || !onSaveProfile || !dirty} onClick={save}>
                Save changes
              </Button>
              <p data-as-note="" role="status">
                {note}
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
              disabled={pending || !onTwoFactorChange}
              checked={twoFactor}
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
          {sessions.map((session) => (
            <div key={session.id} data-as-item={`session:${session.id}`} data-as-session="" role="listitem">
              <svg
                data-as-icon=""
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {deviceIcons[session.kind].map((path) => (
                  <path key={path} d={path} />
                ))}
              </svg>
              <div data-as-device="">
                <strong>{session.device}</strong>
                <span>
                  {session.location} · {session.lastActive}
                </span>
              </div>
              {session.current ? (
                <span data-as-current="">This device</span>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={pending || !onSignOut}
                  data-as-signout=""
                  aria-label={`Sign out of ${session.device}`}
                  onClick={() => signOut([session])}
                >
                  Sign out
                </Button>
              )}
            </div>
          ))}
        </div>
        {others.length > 1 && (
          <Button
            variant="outline"
            size="sm"
            disabled={pending || !onSignOut}
            data-as-item="sign-out-others"
            onClick={() => signOut(others)}
          >
            Sign out of other sessions
          </Button>
        )}
      </div>
      <div data-as-section="">
        <h3>Delete account</h3>
        {deletion === "idle" && (
          <div data-as-item="delete:idle" data-as-row="">
            <p>Delete your account and everything in it. You have {graceDays} days to change your mind.</p>
            <Button variant="outline" disabled={pending || !onDelete} onClick={startDelete}>
              Delete account
            </Button>
          </div>
        )}
        {deletion === "confirming" && (
          <form
            data-as-item="delete:confirming"
            data-as-confirm=""
            noValidate
            onSubmit={(event) => event.preventDefault()}
          >
            <Field name="confirm-delete">
              <FieldLabel>Type {deleteWord} to confirm</FieldLabel>
              <Input
                autoComplete="off"
                spellCheck={false}
                disabled={pending}
                value={typed}
                onValueChange={(value) => setTyped(value)}
              />
            </Field>
            <Button
              type="submit"
              variant="danger"
              disabled={pending || !onDelete || typed !== deleteWord}
              onClick={confirmDelete}
            >
              Delete account
            </Button>
            <Button variant="ghost" disabled={pending} onClick={cancelDelete}>
              Cancel
            </Button>
          </form>
        )}
        {deletion === "scheduled" && (
          <div data-as-item="delete:scheduled" data-as-row="">
            <p>Your account will be deleted in {graceDays} days.</p>
            <Button variant="outline" disabled={pending || !onKeep} onClick={keep}>
              Keep account
            </Button>
          </div>
        )}
      </div>
      <p data-as-announce="" role="status">
        {status}
      </p>
      {failure && <p role="alert">{failure}</p>}
    </section>
  )
}
