"use client"
import { useId, useState, useRef, type KeyboardEvent } from "react"
import { Button } from "./button"
import { Input, InputGroup, InputClear } from "./input"
import { Toggle } from "./toggle"
import { AnimatedNumber } from "./animated-number"
import {
  permissionCountByRole,
  permissionDiff,
  permissionDraft,
  permissionFilter,
  permissionGridKey,
  permissionGroups,
  permissionHas,
  permissionIsLocked,
  permissionNormalizeGrants,
  permissionStage,
  type PermissionMatrixProps,
  type PermissionRole,
  type PermissionItem,
  type PermissionStagedCell,
  type PermissionGrants,
} from "@/lib/sodium-permission-matrix"
import "./permission-matrix.css"

export type {
  PermissionMatrixProps,
  PermissionRole,
  PermissionItem,
  PermissionGrants,
  PermissionChange,
  PermissionApplyPayload,
} from "@/lib/sodium-permission-matrix"

function Lock() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="7" width="8" height="6" rx="1.5" />
      <path d="M6 7V5a2 2 0 0 1 4 0v2" />
    </svg>
  )
}
function Tick() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m4 8 2.5 2.5L12 5" />
    </svg>
  )
}
function Dash() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M5 8h6" />
    </svg>
  )
}
function Search() {
  return (
    <svg
      data-sd-pm-search-icon=""
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="7" cy="7" r="4" />
      <path d="m10 10 3 3" />
    </svg>
  )
}

export function PermissionMatrix(props: PermissionMatrixProps) {
  const id = useId()
  const [inner, setInner] = useState<PermissionGrants>(() =>
    permissionNormalizeGrants(props.roles, props.permissions, props.defaultGrants),
  )
  const [staged, setStaged] = useState<PermissionStagedCell[]>([])
  const [query, setQuery] = useState("")
  const [group, setGroup] = useState<string | null>(() => props.defaultGroup ?? null)
  const [roleFocus, setRoleFocus] = useState<string | null>(null)
  const [changedOnly, setChangedOnly] = useState(false)
  const [review, setReview] = useState(false)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState("")
  const table = useRef<HTMLTableElement>(null)
  const root = useRef<HTMLElement>(null)

  const shownRoles = props.roles.some((role) => role.id === roleFocus)
    ? props.roles.filter((role) => role.id === roleFocus)
    : props.roles
  const baseline = permissionNormalizeGrants(props.roles, props.permissions, props.grants ?? inner)
  const draft = permissionDraft(props.roles, props.permissions, baseline, staged)
  const changes = permissionDiff(props.roles, props.permissions, baseline, draft)
  const counts = permissionCountByRole(changes)
  const groups = permissionGroups(props.permissions)
  const visible = permissionFilter(props.permissions, {
    query,
    group,
    changedOnly,
    changedIds: new Set(changes.map((change) => change.permissionId)),
  })
  const visibleGroups = permissionGroups(visible)
  const orderedVisible = visibleGroups.flatMap((category) => visible.filter((item) => item.group === category))
  const grants = changes.filter((change) => change.after).length

  function stage(role: PermissionRole, permission: PermissionItem, granted: boolean) {
    if (pending || permissionIsLocked(role, permission)) return
    const next = permissionStage(staged, baseline, role.id, permission.id, granted)
    const nextChanges = permissionDiff(
      props.roles,
      props.permissions,
      baseline,
      permissionDraft(props.roles, props.permissions, baseline, next),
    )
    if (!nextChanges.length) {
      restoreReviewFocus()
      setChangedOnly(false)
      setReview(false)
    }
    setStaged(next)
    setNotice("")
    props.onStageChange?.(nextChanges)
  }
  function restoreReviewFocus() {
    if (root.current?.querySelector('[data-slot="permission-matrix-review"]')?.contains(document.activeElement)) {
      requestAnimationFrame(() =>
        root.current?.querySelector<HTMLElement>('[aria-label="Changed permissions only"]')?.focus(),
      )
    }
  }
  function discard() {
    if (pending) return
    restoreReviewFocus()
    props.onDiscard?.(changes)
    setStaged([])
    props.onStageChange?.([])
    setReview(false)
    setChangedOnly(false)
    setNotice("Changes discarded")
  }
  async function apply() {
    if (pending || !changes.length) return
    const payload = { grants: draft, changes }
    setPending(true)
    try {
      await props.onApply?.(payload)
      restoreReviewFocus()
      if (props.grants === undefined) setInner(payload.grants)
      setStaged([])
      props.onStageChange?.([])
      setReview(false)
      setChangedOnly(false)
      setNotice(`${payload.changes.length} ${payload.changes.length === 1 ? "change" : "changes"} applied`)
    } catch {
      setNotice("Could not apply changes. Try again.")
    } finally {
      setPending(false)
    }
  }
  function navigate(event: KeyboardEvent<HTMLTableElement>) {
    const next = permissionGridKey(event.nativeEvent, table.current)
    if (next) {
      event.preventDefault()
      next.focus()
    }
  }

  return (
    <section
      ref={root}
      data-slot="permission-matrix"
      data-role-focused={roleFocus ? "" : undefined}
      data-sodium-block=""
      aria-labelledby={`${id}-title`}
      style={{ "--sd-pm-roles": shownRoles.length } as React.CSSProperties}
    >
      <header data-slot="permission-matrix-header">
        <div data-slot="permission-matrix-heading">
          <h2 data-slot="permission-matrix-title" id={`${id}-title`}>
            {props.title ?? "Workspace permissions"}
          </h2>
          <div data-slot="permission-matrix-summary">
            <AnimatedNumber value={props.roles.length} label="Role count" /> roles ·{" "}
            <AnimatedNumber value={props.permissions.length} label="Permission count" /> permissions
          </div>
        </div>
        <InputGroup data-sd-pm-search="">
          <Search />
          <Input
            type="search"
            placeholder="Find permission"
            aria-label="Search permissions"
            value={query}
            onValueChange={setQuery}
          />
          <InputClear aria-label="Clear permissions search" />
        </InputGroup>
      </header>
      <div data-slot="permission-matrix-toolbar">
        <div data-sd-pm-filters="" role="group" aria-label="Permission categories">
          <Toggle
            size="sm"
            pressed={group === null}
            aria-label="All permissions"
            onPressedChange={() => setGroup(null)}
          >
            All
          </Toggle>
          {groups.map((item) => (
            <Toggle
              key={item}
              size="sm"
              pressed={group === item}
              aria-label={`Filter ${item}`}
              onPressedChange={() => setGroup(item)}
            >
              {item}
            </Toggle>
          ))}
        </div>
        <Toggle size="sm" pressed={changedOnly} onPressedChange={setChangedOnly} aria-label="Changed permissions only">
          Changed only <span data-sd-pm-count-mono="">{changes.length}</span>
        </Toggle>
      </div>
      <div data-sd-pm-role-filter="" role="group" aria-label="Role view">
        <Toggle
          size="sm"
          pressed={roleFocus === null}
          aria-label="Compare all roles"
          onPressedChange={() => setRoleFocus(null)}
        >
          All roles
        </Toggle>
        {props.roles.map((role) => (
          <Toggle
            key={role.id}
            size="sm"
            pressed={roleFocus === role.id}
            aria-label={`Focus role ${role.name}`}
            onPressedChange={() => setRoleFocus(role.id)}
          >
            {role.name}
          </Toggle>
        ))}
      </div>
      <div data-slot="permission-matrix-scroll">
        <table
          ref={table}
          data-slot="permission-matrix-table"
          data-rows={visible.length}
          data-cols={shownRoles.length}
          aria-label="Role permission matrix"
          onKeyDown={navigate}
        >
          <thead>
            <tr>
              <th data-sd-pm-corner="" scope="col">
                Permission
              </th>
              {shownRoles.map((role) => (
                <th key={role.id} scope="col">
                  <div data-sd-pm-role-head="">
                    <span data-sd-pm-role-name="">
                      {role.name}
                      {role.locked ? (
                        <span data-sd-pm-role-lock="">
                          <Lock />
                        </span>
                      ) : null}
                    </span>
                    <span data-sd-pm-role-meta="">
                      {role.members ?? 0} members
                      {counts[role.id] ? <span data-sd-pm-role-pending="">· {counts[role.id]} staged</span> : null}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleGroups.length ? (
              visibleGroups.flatMap((category) => [
                <tr key={`group:${category}`} data-sd-pm-group-row="">
                  <th colSpan={shownRoles.length + 1}>{category}</th>
                </tr>,
                ...visible
                  .filter((item) => item.group === category)
                  .map((permission) => (
                    <tr key={permission.id} data-slot="permission-matrix-row">
                      <th scope="row">
                        <div data-sd-pm-perm="">
                          <span data-sd-pm-perm-name="">
                            {permission.label}
                            {permission.sensitive ? <span data-sd-pm-sensitive="" title="Elevated permission" /> : null}
                          </span>
                          {permission.description ? (
                            <span data-sd-pm-perm-desc="">{permission.description}</span>
                          ) : null}
                        </div>
                      </th>
                      {shownRoles.map((role, col) => {
                        const allowed = permissionHas(draft, role.id, permission.id)
                        const locked = permissionIsLocked(role, permission)
                        const changed = allowed !== permissionHas(baseline, role.id, permission.id)
                        return (
                          <td key={role.id}>
                            <Toggle
                              data-sd-pm-cell=""
                              data-row={orderedVisible.findIndex((item) => item.id === permission.id)}
                              data-col={col}
                              data-granted={allowed ? "" : undefined}
                              data-locked={locked ? "" : undefined}
                              aria-label={`${role.name}: ${permission.label}`}
                              disabled={locked || pending}
                              pressed={allowed}
                              onPressedChange={(value) => stage(role, permission, value)}
                            >
                              <span data-sd-pm-box="" aria-hidden="true">
                                <span data-sd-pm-mark="restricted">
                                  <Dash />
                                </span>
                                <span data-sd-pm-mark="allowed">
                                  <Tick />
                                </span>
                                {locked ? (
                                  <span data-sd-pm-cell-lock="">
                                    <Lock />
                                  </span>
                                ) : null}
                              </span>
                              {changed ? (
                                <span data-sd-pm-delta={allowed ? "grant" : "revoke"} aria-hidden="true" />
                              ) : null}
                            </Toggle>
                          </td>
                        )
                      })}
                    </tr>
                  )),
              ])
            ) : (
              <tr>
                <td colSpan={shownRoles.length + 1} data-slot="permission-matrix-empty">
                  No matching permissions
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {changes.length > 0 ? (
        <section data-slot="permission-matrix-review" aria-label="Staged changes">
          <div data-sd-pm-review-bar="">
            <div data-sd-pm-review-status="">
              <span data-sd-pm-review-count="">
                <AnimatedNumber value={changes.length} label="Staged change count" /> staged
              </span>
              <span data-sd-pm-review-split="">
                <span data-sd-pm-split-grant="">+{grants} grants</span>
                <span data-sd-pm-split-revoke="">−{changes.length - grants} revokes</span>
              </span>
            </div>
            <div data-sd-pm-review-actions="">
              <Button size="sm" variant="ghost" disabled={pending} onClick={discard}>
                Discard changes
              </Button>
              <Toggle
                size="sm"
                variant="outline"
                pressed={review}
                onPressedChange={setReview}
                aria-label="Review changes"
              >
                Review
              </Toggle>
              <Button size="sm" disabled={!review || pending} onClick={apply}>
                {props.applyLabel ?? "Apply changes"}
              </Button>
            </div>
          </div>
          {review ? (
            <ul data-sd-pm-diff-list="">
              {changes.map((change) => (
                <li key={`${change.roleId}:${change.permissionId}`} data-sd-pm-diff-item="">
                  <span data-sd-pm-diff-copy="">
                    <span data-sd-pm-diff-role="">{change.roleName}</span>
                    <span data-sd-pm-diff-perm="">{change.permissionLabel}</span>
                    <span data-sd-pm-diff-state="" data-change={change.after ? "grant" : "revoke"}>
                      {change.after ? "Grant" : "Revoke"}
                    </span>
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Undo ${change.roleName}: ${change.permissionLabel}`}
                    disabled={pending}
                    onClick={() => {
                      const role = props.roles.find((item) => item.id === change.roleId)
                      const permission = props.permissions.find((item) => item.id === change.permissionId)
                      if (role && permission) stage(role, permission, change.before)
                    }}
                  >
                    Undo
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}
      {notice ? (
        <div data-slot="permission-matrix-notice" role="status">
          {notice}
          <Button size="sm" variant="ghost" aria-label="Dismiss notice" onClick={() => setNotice("")}>
            Dismiss
          </Button>
        </div>
      ) : null}
    </section>
  )
}
