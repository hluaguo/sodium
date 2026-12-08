"use client"
import { SetupChecklist, type SetupStep } from "@/components/ui/setup-checklist"

const steps: SetupStep[] = [
  {
    id: "profile",
    title: "Workspace profile",
    summary: "Set the display name and primary region for your workspace.",
    status: "completed",
    values: { name: "Harbor Ops", region: "eu-central" },
    fields: [
      { id: "name", label: "Workspace name", kind: "text", placeholder: "Harbor Ops", required: true },
      {
        id: "region",
        label: "Data region",
        kind: "select",
        required: true,
        options: [
          { value: "us-east", label: "US East" },
          { value: "eu-central", label: "EU Central" },
          { value: "ap-northeast", label: "Asia Pacific" },
        ],
      },
    ],
  },
  {
    id: "access",
    title: "Team access",
    summary: "Choose how teammates join and whether sign-in safeguards apply.",
    status: "pending",
    values: { joinMode: "invite", requireMfa: true },
    fields: [
      {
        id: "joinMode",
        label: "Join policy",
        kind: "choice",
        required: true,
        options: [
          { value: "invite", label: "Invite only", description: "Admins approve each new member" },
          { value: "domain", label: "Verified domain", description: "Anyone on your domain can join" },
        ],
      },
      { id: "requireMfa", label: "Require two-factor sign-in", kind: "toggle", defaultValue: true },
    ],
  },
  {
    id: "notifications",
    title: "Release alerts",
    summary: "Send scheduled summaries to an internal channel or keep alerts manual.",
    optional: true,
    status: "pending",
    values: { channel: "#harbor-ops", cadence: "daily" },
    fields: [
      { id: "channel", label: "Digest channel", kind: "text", placeholder: "#ops-digest" },
      {
        id: "cadence",
        label: "Summary cadence",
        kind: "select",
        options: [
          { value: "daily", label: "Daily morning" },
          { value: "weekly", label: "Weekly Monday" },
          { value: "off", label: "Manual only" },
        ],
      },
    ],
  },
  {
    id: "defaults",
    title: "Project defaults",
    summary: "Pick the starter workflow and activity log policy.",
    status: "pending",
    values: { template: "editorial", auditLog: true },
    fields: [
      {
        id: "template",
        label: "Starter workflow",
        kind: "choice",
        required: true,
        options: [
          { value: "editorial", label: "Editorial board", description: "Draft, review, and publish lanes" },
          { value: "cycle", label: "Weekly cycle", description: "Fixed-window delivery queue" },
        ],
      },
      { id: "auditLog", label: "Keep activity history", kind: "toggle", defaultValue: true },
    ],
  },
]

export function Example() {
  return <SetupChecklist title="Harbor workspace" steps={steps} completeLabel="Finish setup" />
}
