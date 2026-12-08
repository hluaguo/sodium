import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger } from "@/components/ui/select"

const roles = [
  { value: "viewer", label: "Viewer" },
  { value: "editor", label: "Editor" },
  { value: "admin", label: "Admin" },
]

function Example() {
  return (
    <div style={{ display: "grid", gap: "1rem", width: "14rem" }}>
      <Select items={roles} placeholder="Choose a role">
        <SelectLabel>Role</SelectLabel>
        <SelectTrigger />
        <SelectContent>
          {roles.map((role) => (
            <SelectItem key={role.value} value={role.value}>
              {role.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select items={roles} defaultValue="admin" disabled>
        <SelectLabel>Owner role</SelectLabel>
        <SelectTrigger />
        <SelectContent>
          {roles.map((role) => (
            <SelectItem key={role.value} value={role.value}>
              {role.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export { Example }
