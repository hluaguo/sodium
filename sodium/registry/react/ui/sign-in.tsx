"use client"
import { useRef, useState } from "react"
import { Avatar, AvatarFallback } from "./avatar"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { Field, FieldError, FieldLabel } from "./field"
import { Input } from "./input"
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "./password-input"
import {
  emailProblem,
  initialsFor,
  passwordProblem,
  sentMessage,
  type SignInCredentials,
  type SignInLinkReason,
  type SignInView,
} from "@/lib/sodium-sign-in"
import { createPendingAction } from "@/lib/sodium-pending-action"
import "./sign-in.css"

export type { SignInCredentials, SignInLinkReason }
export type SignInProps = {
  /** Checks the credentials. Throw or reject with an Error to show its message. */
  onSignIn?: (credentials: SignInCredentials) => unknown
  /** Sends a sign-in or password reset link. */
  onSendLink?: (email: string, reason: SignInLinkReason) => unknown
  /** Signs in with a passkey. Return the account's email to show it. */
  onPasskey?: () => unknown
  onSignOut?: () => unknown
}

export function SignIn({ onSignIn, onSendLink, onPasskey, onSignOut }: SignInProps = {}) {
  const [view, setView] = useState<SignInView>("form")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [remember, setRemember] = useState(true)
  const [checkEmail, setCheckEmail] = useState(false)
  const [checkPassword, setCheckPassword] = useState(false)
  const [failure, setFailure] = useState("")
  const [pending, setPending] = useState(false)
  const [runAction] = useState(() => createPendingAction(setPending, setFailure))
  const [reason, setReason] = useState<SignInLinkReason>("sign-in")
  const [resent, setResent] = useState(false)
  const [account, setAccount] = useState("")
  const emailField = useRef<HTMLInputElement>(null)
  const passwordField = useRef<HTMLInputElement>(null)
  const emailError = checkEmail ? emailProblem(email) : undefined
  const passwordError = checkPassword ? passwordProblem(password) : undefined

  function signIn() {
    const handle = onSignIn
    if (!handle) return
    setCheckEmail(true)
    setCheckPassword(true)
    const address = email.trim()
    if (emailProblem(address)) return emailField.current?.focus()
    if (passwordProblem(password)) return passwordField.current?.focus()
    return runAction(async () => {
      await handle({ email: address, password: password, remember: remember })
      setAccount(address)
      setView("done")
    })
  }
  function sendLink(next: SignInLinkReason, resend = false) {
    const handle = onSendLink
    if (!handle) return
    const address = email.trim()
    setCheckEmail(true)
    if (emailProblem(address)) return emailField.current?.focus()
    return runAction(async () => {
      await handle(address, next)
      setReason(next)
      setResent(resend)
      setView("sent")
    })
  }
  function passkey() {
    const handle = onPasskey
    if (!handle) return
    return runAction(async () => {
      const result = await handle()
      setAccount(typeof result === "string" ? result : "")
      setView("done")
    })
  }
  function signOut() {
    const handle = onSignOut
    if (!handle) return
    return runAction(async () => {
      await handle()
      setAccount("")
      setPassword("")
      setCheckPassword(false)
      setView("form")
    })
  }

  return (
    <section data-slot="sign-in" aria-label="Sign in">
      <div data-si-scene="">
        {view === "form" && (
          <div data-si-view="form">
            <h2>Sign in</h2>
            <form data-si-form="" noValidate onSubmit={(event) => event.preventDefault()}>
              <Field name="email" invalid={!!emailError}>
                <FieldLabel>Email</FieldLabel>
                <Input
                  ref={emailField}
                  disabled={pending}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onValueChange={(value) => setEmail(value)}
                />
                {emailError && <FieldError match>{emailError}</FieldError>}
              </Field>
              <Field name="password" invalid={!!passwordError}>
                <div data-si-label-row="">
                  <FieldLabel>Password</FieldLabel>
                  <Button variant="ghost" size="sm" disabled={pending || !onSendLink} onClick={() => sendLink("reset")}>
                    Forgot password?
                  </Button>
                </div>
                <PasswordInput
                  disabled={pending}
                  autoComplete="current-password"
                  value={password}
                  onValueChange={(value) => {
                    setPassword(value)
                    setFailure("")
                  }}
                >
                  <PasswordInputControl ref={passwordField} />
                  <PasswordInputToggle aria-label="Show password">
                    <span data-sd-password-show="" aria-hidden="true">
                      Show
                    </span>
                    <span data-sd-password-hide="" aria-hidden="true">
                      Hide
                    </span>
                  </PasswordInputToggle>
                </PasswordInput>
                {passwordError && <FieldError match>{passwordError}</FieldError>}
              </Field>
              <label data-si-remember="">
                <Checkbox checked={remember} onCheckedChange={(checked) => setRemember(checked === true)} />
                Keep me signed in
              </label>
              <Button type="submit" data-si-submit="" disabled={pending || !onSignIn} onClick={signIn}>
                Sign in
              </Button>
            </form>
            <p data-si-or="">or</p>
            <div data-si-alt="">
              <Button variant="outline" disabled={pending || !onPasskey} onClick={passkey}>
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 7.5a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5Zm-4 6.5c0-2.2 1.8-4 4-4h1m5 4v-4.5m0 0a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5Zm0 2h1.5" />
                </svg>
                Continue with passkey
              </Button>
              <Button variant="ghost" disabled={pending || !onSendLink} onClick={() => sendLink("sign-in")}>
                Email me a link
              </Button>
            </div>
          </div>
        )}
        {view === "sent" && (
          <div data-si-view="sent" data-si-message="">
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2 4h12v8H2Zm0 0 6 5 6-5" />
            </svg>
            <h2>Check your email</h2>
            <p role="status">
              {sentMessage(reason)} <strong>{email.trim()}</strong>.{resent ? " We sent another one." : ""}
            </p>
            <div data-si-actions="">
              <Button variant="outline" disabled={pending || !onSendLink} onClick={() => sendLink(reason, true)}>
                Resend link
              </Button>
              <Button
                variant="ghost"
                disabled={pending}
                onClick={() => {
                  setFailure("")
                  setView("form")
                }}
              >
                Use a different email
              </Button>
            </div>
          </div>
        )}
        {view === "done" && (
          <div data-si-view="done" data-si-message="">
            <Avatar size="lg">
              <AvatarFallback>{initialsFor(account)}</AvatarFallback>
            </Avatar>
            <h2>Signed in</h2>
            <p role="status">
              {account ? (
                <>
                  Signed in as <strong>{account}</strong>.
                </>
              ) : (
                "Signed in."
              )}
            </p>
            <div data-si-actions="">
              <Button variant="outline" disabled={pending || !onSignOut} onClick={signOut}>
                Sign out
              </Button>
            </div>
          </div>
        )}
      </div>
      {failure && <p role="alert">{failure}</p>}
    </section>
  )
}
