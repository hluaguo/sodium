import { SignIn, type SignInCredentials } from "@/components/ui/sign-in"

/** The demo's own check: any password of 8 characters or more signs in. */
function demoSignIn(credentials: SignInCredentials) {
  if (credentials.password.length < 8) throw new Error("Incorrect email or password.")
}

export function Example() {
  return (
    <SignIn
      onSignIn={demoSignIn}
      onPasskey={() => "ada@example.com"}
      onSendLink={() => undefined}
      onSignOut={() => undefined}
    />
  )
}
