import { For } from "solid-js"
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
          <For each={roles}>{(role) => <SelectItem value={role.value}>{role.label}</SelectItem>}</For>
        </SelectContent>
      </Select>
      <Select items={roles} defaultValue="admin" disabled>
        <SelectLabel>Owner role</SelectLabel>
        <SelectTrigger />
        <SelectContent>
          <For each={roles}>{(role) => <SelectItem value={role.value}>{role.label}</SelectItem>}</For>
        </SelectContent>
      </Select>
    </div>
  )
}

export { Example }
