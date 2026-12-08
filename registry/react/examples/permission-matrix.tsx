import {
  PermissionMatrix,
  type PermissionRole,
  type PermissionItem,
  type PermissionGrants,
} from "@/components/ui/permission-matrix"

const roles: PermissionRole[] = [
  { id: "owner", name: "Owner", members: 2, locked: true },
  { id: "editor", name: "Editor", members: 8 },
  { id: "reviewer", name: "Reviewer", members: 4 },
]
const permissions: PermissionItem[] = [
  {
    id: "read",
    label: "View projects",
    group: "Projects",
    description: "Read project details and activity",
    lockedRoles: ["editor", "reviewer"],
  },
  { id: "edit", label: "Edit projects", group: "Projects", description: "Update project content" },
  { id: "archive", label: "Archive projects", group: "Projects", sensitive: true },
  { id: "invite", label: "Invite members", group: "Team", description: "Send workspace invitations" },
  { id: "roles", label: "Manage roles", group: "Team", sensitive: true },
  { id: "billing", label: "View billing", group: "Billing" },
  { id: "plan", label: "Change plan", group: "Billing", sensitive: true },
]
const grants: PermissionGrants = {
  owner: permissions.map((permission) => permission.id),
  editor: ["read", "edit", "invite"],
  reviewer: ["read"],
}

export function Example() {
  return (
    <PermissionMatrix title="Workspace permissions" roles={roles} permissions={permissions} defaultGrants={grants} />
  )
}
