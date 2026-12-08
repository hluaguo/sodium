/**
 * Framework-independent permission matrix model, diffing, filtering, and
 * keyboard grid navigation for Sodium's PermissionMatrix block.
 */

export type PermissionRole = {
  id: string
  name: string
  members?: number
  /** Locked roles cannot be edited in the matrix (e.g. protected owner defaults). */
  locked?: boolean
}

export type PermissionItem = {
  id: string
  label: string
  group: string
  description?: string
  /** Marks elevated permissions with a subtle visual indicator. */
  sensitive?: boolean
  /** Role ids where this permission is locked read-only. */
  lockedRoles?: string[]
}

/** Maps role id -> granted permission ids. */
export type PermissionGrants = Record<string, string[]>

export type PermissionChange = {
  roleId: string
  roleName: string
  permissionId: string
  permissionLabel: string
  group: string
  sensitive: boolean
  before: boolean
  after: boolean
}

export type PermissionApplyPayload = {
  grants: PermissionGrants
  changes: PermissionChange[]
}

export type PermissionMatrixProps = {
  /** Heading and accessible name. Defaults to `"Workspace permissions"`. */
  title?: string
  /** Role columns in display order. */
  roles: PermissionRole[]
  /** Permission rows grouped by `group`. */
  permissions: PermissionItem[]
  /** Controlled baseline grants. Changes stay staged locally until applied. */
  grants?: PermissionGrants
  /** Initial baseline grants when uncontrolled. */
  defaultGrants?: PermissionGrants
  /** Initial active category filter. `null` shows all groups. */
  defaultGroup?: string | null
  /** Label for the commit button in the review bar. Defaults to `"Apply changes"`. */
  applyLabel?: string
  /** Called whenever the staged local diff changes. */
  onStageChange?: (changes: PermissionChange[]) => void
  /** Called when the user explicitly applies staged changes. Return a Promise for pending state. */
  onApply?: (payload: PermissionApplyPayload) => unknown
  /** Called when the user explicitly discards staged changes. */
  onDiscard?: (changes: PermissionChange[]) => void
}

export function permissionNormalizeGrants(
  roles: PermissionRole[],
  permissions: PermissionItem[],
  grants?: PermissionGrants,
): PermissionGrants {
  const validPermissions = new Set(permissions.map((item) => item.id))
  const normalized: PermissionGrants = {}
  for (const role of roles) {
    const raw = grants?.[role.id] ?? []
    const unique = Array.from(new Set(raw.filter((id) => validPermissions.has(id))))
    unique.sort()
    normalized[role.id] = unique
  }
  return normalized
}

export function permissionHas(grants: PermissionGrants, roleId: string, permissionId: string): boolean {
  return (grants[roleId] ?? []).includes(permissionId)
}

export function permissionIsLocked(role: PermissionRole, permission: PermissionItem): boolean {
  return role.locked === true || (permission.lockedRoles?.includes(role.id) ?? false)
}

export function permissionToggleGrant(
  grants: PermissionGrants,
  roleId: string,
  permissionId: string,
): PermissionGrants {
  const current = grants[roleId] ?? []
  const exists = current.includes(permissionId)
  const nextList = exists ? current.filter((id) => id !== permissionId) : [...current, permissionId].sort()
  return { ...grants, [roleId]: nextList }
}

export function permissionRevertCell(
  draft: PermissionGrants,
  baseline: PermissionGrants,
  roleId: string,
  permissionId: string,
): PermissionGrants {
  const baseValue = permissionHas(baseline, roleId, permissionId)
  const draftValue = permissionHas(draft, roleId, permissionId)
  if (baseValue === draftValue) return draft
  return permissionToggleGrant(draft, roleId, permissionId)
}

export function permissionDiff(
  roles: PermissionRole[],
  permissions: PermissionItem[],
  baseline: PermissionGrants,
  draft: PermissionGrants,
): PermissionChange[] {
  const changes: PermissionChange[] = []
  for (const permission of permissions) {
    for (const role of roles) {
      if (permissionIsLocked(role, permission)) continue
      const before = permissionHas(baseline, role.id, permission.id)
      const after = permissionHas(draft, role.id, permission.id)
      if (before !== after) {
        changes.push({
          roleId: role.id,
          roleName: role.name,
          permissionId: permission.id,
          permissionLabel: permission.label,
          group: permission.group,
          sensitive: permission.sensitive === true,
          before,
          after,
        })
      }
    }
  }
  return changes
}

export function permissionGroups(permissions: PermissionItem[]): string[] {
  const seen = new Set<string>()
  const groups: string[] = []
  for (const permission of permissions) {
    if (!seen.has(permission.group)) {
      seen.add(permission.group)
      groups.push(permission.group)
    }
  }
  return groups
}

export function permissionFilter(
  permissions: PermissionItem[],
  options: { query: string; group: string | null; changedOnly: boolean; changedIds: Set<string> },
): PermissionItem[] {
  const needle = options.query.trim().toLowerCase()
  return permissions.filter((item) => {
    if (options.group && item.group !== options.group) return false
    if (options.changedOnly && !options.changedIds.has(item.id)) return false
    if (!needle) return true
    return (
      item.label.toLowerCase().includes(needle) ||
      item.group.toLowerCase().includes(needle) ||
      (item.description?.toLowerCase().includes(needle) ?? false)
    )
  })
}

export function permissionCountByRole(changes: PermissionChange[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const change of changes) {
    counts[change.roleId] = (counts[change.roleId] ?? 0) + 1
  }
  return counts
}

export function permissionGridKey(
  event: KeyboardEvent,
  table: HTMLTableElement | null | undefined,
): HTMLElement | null {
  if (!table || event.altKey || event.ctrlKey || event.metaKey) return null
  const active = document.activeElement as HTMLElement | null
  if (!active || !active.hasAttribute("data-sd-pm-cell") || !table.contains(active)) return null
  const row = Number(active.getAttribute("data-row"))
  const col = Number(active.getAttribute("data-col"))
  if (Number.isNaN(row) || Number.isNaN(col)) return null

  const rows = Number(table.getAttribute("data-rows") ?? "0")
  const cols = Number(table.getAttribute("data-cols") ?? "0")
  let nextRow = row
  let nextCol = col
  let rowStep = 0
  let colStep = 0

  switch (event.key) {
    case "ArrowRight":
      colStep = 1
      nextCol++
      break
    case "ArrowLeft":
      colStep = -1
      nextCol--
      break
    case "ArrowDown":
      rowStep = 1
      nextRow++
      break
    case "ArrowUp":
      rowStep = -1
      nextRow--
      break
    case "Home":
      colStep = 1
      nextCol = 0
      break
    case "End":
      colStep = -1
      nextCol = cols - 1
      break
    default:
      return null
  }

  while (nextRow >= 0 && nextRow < rows && nextCol >= 0 && nextCol < cols) {
    const next = table.querySelector<HTMLElement>(`[data-sd-pm-cell][data-row="${nextRow}"][data-col="${nextCol}"]`)
    if (next && !next.hasAttribute("disabled") && next.getAttribute("aria-disabled") !== "true") return next
    nextRow += rowStep
    nextCol += colStep
  }
  return null
}

/** Staged cells record intent relative to the latest baseline, not a stale full copy. */
export type PermissionStagedCell = { roleId: string; permissionId: string; granted: boolean }

export function permissionDraft(
  roles: PermissionRole[],
  permissions: PermissionItem[],
  baseline: PermissionGrants,
  staged: PermissionStagedCell[],
): PermissionGrants {
  let draft = baseline
  for (const cell of staged) {
    const role = roles.find((item) => item.id === cell.roleId)
    const permission = permissions.find((item) => item.id === cell.permissionId)
    if (!role || !permission || permissionIsLocked(role, permission)) continue
    if (permissionHas(draft, role.id, permission.id) !== cell.granted) {
      draft = permissionToggleGrant(draft, role.id, permission.id)
    }
  }
  return draft
}

export function permissionStage(
  staged: PermissionStagedCell[],
  baseline: PermissionGrants,
  roleId: string,
  permissionId: string,
  granted: boolean,
): PermissionStagedCell[] {
  const rest = staged.filter((cell) => cell.roleId !== roleId || cell.permissionId !== permissionId)
  return permissionHas(baseline, roleId, permissionId) === granted ? rest : [...rest, { roleId, permissionId, granted }]
}
