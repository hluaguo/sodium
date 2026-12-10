"use client"
import { ApprovalInbox, type Request } from "@/components/ui/approval-inbox"

const requests: Request[] = [
  {
    id: "AR-104",
    title: "Publish weekly report",
    actor: "Report assistant",
    time: "2m ago",
    detail: "Publish the reviewed weekly report to the team workspace.",
    consequences: "The draft will become visible to the project team.",
    state: "pending",
    target: "workspace/weekly-report.md",
    scope: "12 team members",
  },
  {
    id: "AR-103",
    title: "Update project notes",
    actor: "Research assistant",
    time: "12m ago",
    detail: "Replace outdated notes with the reviewed summary.",
    consequences: "One project document will be updated.",
    state: "pending",
    target: "project/notes.md",
    scope: "1 document · +18 −6 lines",
  },
  {
    id: "AR-102",
    title: "Create release checklist",
    actor: "Planning assistant",
    time: "1h ago",
    detail: "Create a checklist with five release tasks.",
    consequences: "Five draft tasks will be created.",
    state: "approved",
    target: "releases/v1.5-checklist",
    scope: "5 draft tasks",
  },
  {
    id: "AR-101",
    title: "Archive old draft",
    actor: "Report assistant",
    time: "Yesterday",
    detail: "Archive a superseded draft.",
    consequences: "The old draft will be moved to the archive.",
    state: "rejected",
    target: "archive/weekly-draft-v1.md",
    scope: "1 file",
  },
]

export function Example() {
  return <ApprovalInbox initialRequests={requests} />
}
