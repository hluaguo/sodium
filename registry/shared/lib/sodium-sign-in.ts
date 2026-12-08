export type SignInCredentials = { email: string; password: string; remember: boolean }
export type SignInLinkReason = "sign-in" | "reset"
export type SignInView = "form" | "sent" | "done"

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function emailProblem(email: string): string | undefined {
  if (!email.trim()) return "Enter your email address."
  if (!emailPattern.test(email.trim())) return "Enter a valid email address."
  return undefined
}

export function passwordProblem(password: string): string | undefined {
  return password ? undefined : "Enter your password."
}

/** The demo's own check: any password of 8 characters or more signs in. */
export async function demoSignIn(credentials: SignInCredentials) {
  if (credentials.password.length < 8) throw new Error("Incorrect email or password.")
}

/** "ada.lovelace@example.com" → "AL". */
export function initialsFor(email: string): string {
  const name = email.split("@")[0] ?? ""
  const parts = name.split(/[._\-+]+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)
  return letters.toUpperCase() || "?"
}

export function sentMessage(reason: SignInLinkReason) {
  return reason === "reset" ? "We sent a password reset link to" : "We sent a sign-in link to"
}
