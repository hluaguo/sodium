import { ApprovalBatch, ApprovalRequest, type ApprovalTier } from "@/components/ui/approval-request"

const details: Record<ApprovalTier, { title: string; description: string; detail: string }> = {
  read: {
    title: "Read the billing database",
    description: "Runs one read-only query against production.",
    detail: "SELECT plan, seats FROM accounts WHERE id = 4821;",
  },
  write: {
    title: "Push 3 commits to main",
    description: "Publishes the session fix to the shared branch.",
    detail: "git push origin fix/session-expiry:main",
  },
  destructive: {
    title: "Delete 14 stale branches",
    description: "Removes them from origin. This can't be undone.",
    detail: "git push origin --delete wip-auth spike-cache …",
  },
}

export function Example(props: { tier?: ApprovalTier } = {}) {
  const tier = () => props.tier ?? "write"
  return (
    <div style={{ display: "grid", gap: "1rem", width: "min(100%, 28rem)", "min-width": "0" }}>
      <ApprovalRequest
        tier={tier()}
        allowAlways
        title={details[tier()].title}
        description={details[tier()].description}
        detail={details[tier()].detail}
      />
      <ApprovalBatch
        title="Apply 3 file edits"
        items={[
          { id: "session", title: "Edit src/auth/session.ts", detail: "+12 −4" },
          { id: "test", title: "Edit src/auth/session.test.ts", detail: "+28" },
          { id: "changelog", title: "Edit CHANGELOG.md", detail: "+2" },
        ]}
      />
    </div>
  )
}
