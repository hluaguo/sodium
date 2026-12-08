import { Citation } from "@/components/ui/citation"

export function Example() {
  return (
    <p style={{ width: "min(100%, 30rem)", margin: "0", "font-size": "var(--sd-text-md)", "line-height": "1.7" }}>
      Refresh tokens should rotate on every use, so a stolen token works at most once
      <Citation
        sources={[
          {
            title: "OAuth 2.0 Security Best Current Practice",
            url: "https://datatracker.ietf.org/doc/html/rfc9700",
            description: "Refresh token rotation and sender-constrained tokens for public clients.",
          },
        ]}
      />
      . Short access-token lifetimes limit the damage further
      <Citation
        sources={[
          {
            title: "Session Management Cheat Sheet",
            url: "https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html",
            description: "Idle and absolute timeouts, renewal, and invalidation.",
          },
          {
            title: "Digital Identity Guidelines: Authentication",
            url: "https://pages.nist.gov/800-63-4/sp800-63b.html",
            description: "Reauthentication requirements by assurance level.",
          },
        ]}
      />
      .
    </p>
  )
}
