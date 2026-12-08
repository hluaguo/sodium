import { DiffReview, type DiffFile } from "@/components/ui/diff-review"

const files: DiffFile[] = [
  {
    path: "src/auth/session.ts",
    hunks: [
      {
        id: "session-1",
        header: "@@ -14,6 +14,9 @@ export function refresh",
        lines: [
          { type: "ctx", text: "export function refresh(session: Session) {" },
          { type: "del", text: "  if (session.expiresAt < Date.now()) return null" },
          { type: "add", text: "  const margin = 60_000" },
          { type: "add", text: "  if (session.expiresAt - margin < Date.now()) {" },
          { type: "add", text: "    return renew(session)" },
          { type: "add", text: "  }" },
          { type: "ctx", text: "  return session" },
        ],
      },
      {
        id: "session-2",
        header: "@@ -41,3 +44,3 @@ const TTL",
        lines: [
          { type: "del", text: "const TTL = 30 * 60 * 1000" },
          { type: "add", text: "const TTL = 30 * MINUTE" },
        ],
      },
    ],
  },
  {
    path: "src/auth/session.test.ts",
    hunks: [
      {
        id: "test-1",
        header: "@@ -88,0 +88,5 @@",
        lines: [
          { type: "add", text: 'it("renews a session a minute before expiry", () => {' },
          { type: "add", text: "  vi.advanceTimersByTime(29 * MINUTE)" },
          { type: "add", text: "  expect(refresh(session)?.token).not.toBe(session.token)" },
          { type: "add", text: "})" },
        ],
      },
    ],
  },
]

export function Example() {
  return (
    <div style={{ width: "min(100%, 34rem)", "min-width": "0" }}>
      <DiffReview files={files} defaultValue={{ "session-2": "kept" }} />
    </div>
  )
}
