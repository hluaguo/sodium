"use client"
import { useState } from "react"
import { Stepper } from "@/components/ui/stepper"

export function Example() {
  const [finished, setFinished] = useState(false)
  return (
    <Stepper
      label="Workspace setup"
      onComplete={() => setFinished(true)}
      steps={[
        {
          id: "account",
          title: "Account",
          summary: "Confirm your sign-in address.",
          content: <strong>alex@northline.studio</strong>,
        },
        {
          id: "workspace",
          title: "Workspace",
          summary: "Confirm the workspace your team will share.",
          content: <strong>Northline Studio</strong>,
        },
        {
          id: "permissions",
          title: "Permissions",
          summary: "Review who can join your workspace.",
          content: <strong>Invited members only</strong>,
        },
        {
          id: "review",
          title: "Review",
          summary: "Your account will be the workspace owner.",
          content: (
            <strong role="status">
              {finished ? "Workspace setup complete." : "Ready to create Northline Studio."}
            </strong>
          ),
        },
      ]}
    />
  )
}
