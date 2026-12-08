import { Terminal, type TerminalStatus } from "@/components/ui/terminal"

const output = `> vitest run src/auth

 ✓ session.test.ts > creates a session
 ✓ session.test.ts > rejects an unknown token
 ✓ session.test.ts > renews before expiry
 ✓ session.test.ts > keeps the same user id
 ✓ refresh.test.ts > rotates the refresh token
 ✓ refresh.test.ts > revokes a reused token
 ✓ refresh.test.ts > honors the idle timeout
 ✓ cookies.test.ts > sets SameSite=Lax
 ✓ cookies.test.ts > marks the cookie Secure
 ✓ cookies.test.ts > clears on sign-out

 Test Files  3 passed (3)
      Tests  10 passed (10)
   Duration  2.41s`

export function Example(props: { status?: TerminalStatus } = {}) {
  const status = () => props.status ?? "success"
  return (
    <div style={{ width: "min(100%, 32rem)", "min-width": "0" }}>
      <Terminal
        command="pnpm vitest run src/auth"
        status={status()}
        duration="2.4s"
        exitCode={1}
        output={
          status() === "error"
            ? output
                .replace("✓ cookies.test.ts > clears on sign-out", "✗ cookies.test.ts > clears on sign-out")
                .replace("10 passed (10)", "9 passed | 1 failed (10)")
            : status() === "running"
              ? output.split("\n").slice(0, 8).join("\n")
              : output
        }
      />
    </div>
  )
}
