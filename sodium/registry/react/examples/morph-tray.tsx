"use client"
import { MorphTray, type MorphTrayView } from "@/components/ui/morph-tray"

const views: MorphTrayView[] = [
  {
    id: "menu",
    title: "Workspace actions",
    items: [
      { label: "Workspace access", view: "access" },
      { label: "Export bundle", view: "export" },
      { label: "Revoke sessions", view: "revoke" },
    ],
  },
  {
    id: "access",
    parent: "menu",
    title: "Workspace access",
    description: "Choose a role for new members.",
    items: [
      { label: "Viewer", view: "viewer" },
      { label: "Editor", view: "editor" },
    ],
  },
  {
    id: "viewer",
    parent: "access",
    title: "Viewer access",
    description: "New members can read workspace projects.",
    confirmAction: { id: "access", label: "Apply viewer role", detail: "viewer", status: "Viewer role applied." },
  },
  {
    id: "editor",
    parent: "access",
    title: "Editor access",
    description: "New members can create and edit workspace projects.",
    confirmAction: { id: "access", label: "Apply editor role", detail: "editor", status: "Editor role applied." },
  },
  {
    id: "export",
    parent: "menu",
    title: "Export bundle",
    description: "Include all workspace projects in one archive.",
    confirmAction: { id: "export", label: "Create archive", status: "Export bundle created." },
  },
  {
    id: "revoke",
    parent: "menu",
    title: "Revoke sessions",
    tone: "danger",
    description: "Sign out all other devices. This device stays signed in.",
    confirmAction: { id: "revoke", label: "Revoke other sessions", status: "Other sessions revoked." },
  },
]

export function Example() {
  return (
    <div style={{ width: "min(100%, 26rem)" }}>
      <MorphTray views={views} />
    </div>
  )
}
