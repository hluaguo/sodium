import { createMemo, createSignal, createUniqueId, For, Show } from "solid-js"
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
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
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
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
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
      stroke-width="1.5"
      stroke-linecap="round"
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
      stroke-width="1.5"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <circle cx="7" cy="7" r="4" />
      <path d="m10 10 3 3" />
    </svg>
  )
}

export function PermissionMatrix(props: PermissionMatrixProps) {
  const id = createUniqueId()
  const [inner, setInner] = createSignal<PermissionGrants>(() =>
    permissionNormalizeGrants(props.roles, props.permissions, props.defaultGrants),
  )
  const [staged, setStaged] = createSignal<PermissionStagedCell[]>([])
  const [query, setQuery] = createSignal("")
  const [group, setGroup] = createSignal<string | null>(() => props.defaultGroup ?? null)
  const [roleFocus, setRoleFocus] = createSignal<string | null>(null)
  const [changedOnly, setChangedOnly] = createSignal(false)
  const [review, setReview] = createSignal(false)
  const [pending, setPending] = createSignal(false)
  const [notice, setNotice] = createSignal("")
  let table: HTMLTableElement | undefined
  let root: HTMLElement | undefined

  const shownRoles = createMemo(() =>
    props.roles.some((role) => role.id === roleFocus())
      ? props.roles.filter((role) => role.id === roleFocus())
      : props.roles,
  )
  const baseline = createMemo(() => permissionNormalizeGrants(props.roles, props.permissions, props.grants ?? inner()))
  const draft = createMemo(() => permissionDraft(props.roles, props.permissions, baseline(), staged()))
  const changes = createMemo(() => permissionDiff(props.roles, props.permissions, baseline(), draft()))
  const counts = createMemo(() => permissionCountByRole(changes()))
  const groups = createMemo(() => permissionGroups(props.permissions))
  const visible = createMemo(() =>
    permissionFilter(props.permissions, {
      query: query(),
      group: group(),
      changedOnly: changedOnly(),
      changedIds: new Set(changes().map((change) => change.permissionId)),
    }),
  )
  const visibleGroups = createMemo(() => permissionGroups(visible()))
  const orderedVisible = createMemo(() =>
    visibleGroups().flatMap((category) => visible().filter((item) => item.group === category)),
  )
  const grants = createMemo(() => changes().filter((change) => change.after).length)

  function stage(role: PermissionRole, permission: PermissionItem, granted: boolean) {
    if (pending() || permissionIsLocked(role, permission)) return
    const next = permissionStage(staged(), baseline(), role.id, permission.id, granted)
    const nextChanges = permissionDiff(
      props.roles,
      props.permissions,
      baseline(),
      permissionDraft(props.roles, props.permissions, baseline(), next),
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
    if (root?.querySelector('[data-slot="permission-matrix-review"]')?.contains(document.activeElement)) {
      requestAnimationFrame(() => root?.querySelector<HTMLElement>('[aria-label="Changed permissions only"]')?.focus())
    }
  }
  function discard() {
    if (pending()) return
    restoreReviewFocus()
    props.onDiscard?.(changes())
    setStaged([])
    props.onStageChange?.([])
    setReview(false)
    setChangedOnly(false)
    setNotice("Changes discarded")
  }
  async function apply() {
    if (pending() || !changes().length) return
    const payload = { grants: draft(), changes: changes() }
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
  function navigate(event: KeyboardEvent) {
    const next = permissionGridKey(event, table)
    if (next) {
      event.preventDefault()
      next.focus()
    }
  }

  return (
    <section
      ref={root}
      data-slot="permission-matrix"
      data-role-focused={roleFocus() ? "" : undefined}
      data-sodium-block=""
      aria-labelledby={`${id}-title`}
      style={{ "--sd-pm-roles": shownRoles().length }}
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
            value={query()}
            onValueChange={setQuery}
          />
          <InputClear aria-label="Clear permissions search" />
        </InputGroup>
      </header>
      <div data-slot="permission-matrix-toolbar">
        <div data-sd-pm-filters="" role="group" aria-label="Permission categories">
          <Toggle
            size="sm"
            pressed={group() === null}
            aria-label="All permissions"
            onPressedChange={() => setGroup(null)}
          >
            All
          </Toggle>
          <For each={groups()}>
            {(item) => (
              <Toggle
                size="sm"
                pressed={group() === item}
                aria-label={`Filter ${item}`}
                onPressedChange={() => setGroup(item)}
              >
                {item}
              </Toggle>
            )}
          </For>
        </div>
        <Toggle
          size="sm"
          pressed={changedOnly()}
          onPressedChange={setChangedOnly}
          aria-label="Changed permissions only"
        >
          Changed only <span data-sd-pm-count-mono="">{changes().length}</span>
        </Toggle>
      </div>
      <div data-sd-pm-role-filter="" role="group" aria-label="Role view">
        <Toggle
          size="sm"
          pressed={roleFocus() === null}
          aria-label="Compare all roles"
          onPressedChange={() => setRoleFocus(null)}
        >
          All roles
        </Toggle>
        <For each={props.roles} keyed={(role) => role.id}>
          {(role) => (
            <Toggle
              size="sm"
              pressed={roleFocus() === role().id}
              aria-label={`Focus role ${role().name}`}
              onPressedChange={() => setRoleFocus(role().id)}
            >
              {role().name}
            </Toggle>
          )}
        </For>
      </div>
      <div data-slot="permission-matrix-scroll">
        <table
          ref={table}
          data-slot="permission-matrix-table"
          data-rows={visible().length}
          data-cols={shownRoles().length}
          aria-label="Role permission matrix"
          onKeyDown={navigate}
        >
          <thead>
            <tr>
              <th data-sd-pm-corner="" scope="col">
                Permission
              </th>
              <For each={shownRoles()} keyed={(role) => role.id}>
                {(role) => (
                  <th scope="col">
                    <div data-sd-pm-role-head="">
                      <span data-sd-pm-role-name="">
                        {role().name}
                        <Show when={role().locked}>
                          <span data-sd-pm-role-lock="">
                            <Lock />
                          </span>
                        </Show>
                      </span>
                      <span data-sd-pm-role-meta="">
                        {role().members ?? 0} members
                        <Show when={counts()[role().id]}>
                          <span data-sd-pm-role-pending="">· {counts()[role().id]} staged</span>
                        </Show>
                      </span>
                    </div>
                  </th>
                )}
              </For>
            </tr>
          </thead>
          <tbody>
            <For
              each={visibleGroups()}
              fallback={
                <tr>
                  <td colspan={shownRoles().length + 1} data-slot="permission-matrix-empty">
                    No matching permissions
                  </td>
                </tr>
              }
            >
              {(category) => (
                <>
                  <tr data-sd-pm-group-row="">
                    <th colspan={shownRoles().length + 1}>{category}</th>
                  </tr>
                  <For each={visible().filter((item) => item.group === category)} keyed={(item) => item.id}>
                    {(permission) => (
                      <tr data-slot="permission-matrix-row">
                        <th scope="row">
                          <div data-sd-pm-perm="">
                            <span data-sd-pm-perm-name="">
                              {permission().label}
                              <Show when={permission().sensitive}>
                                <span data-sd-pm-sensitive="" title="Elevated permission" />
                              </Show>
                            </span>
                            <Show when={permission().description}>
                              <span data-sd-pm-perm-desc="">{permission().description}</span>
                            </Show>
                          </div>
                        </th>
                        <For each={shownRoles()} keyed={(role) => role.id}>
                          {(role, col) => {
                            const allowed = () => permissionHas(draft(), role().id, permission().id)
                            const locked = () => permissionIsLocked(role(), permission())
                            const changed = () => allowed() !== permissionHas(baseline(), role().id, permission().id)
                            return (
                              <td>
                                <Toggle
                                  data-sd-pm-cell=""
                                  data-row={orderedVisible().findIndex((item) => item.id === permission().id)}
                                  data-col={col()}
                                  data-granted={allowed() ? "" : undefined}
                                  data-locked={locked() ? "" : undefined}
                                  aria-label={`${role().name}: ${permission().label}`}
                                  disabled={locked() || pending()}
                                  pressed={allowed()}
                                  onPressedChange={(value) => stage(role(), permission(), value)}
                                >
                                  <span data-sd-pm-box="" aria-hidden="true">
                                    <span data-sd-pm-mark="restricted">
                                      <Dash />
                                    </span>
                                    <span data-sd-pm-mark="allowed">
                                      <Tick />
                                    </span>
                                    <Show when={locked()}>
                                      <span data-sd-pm-cell-lock="">
                                        <Lock />
                                      </span>
                                    </Show>
                                  </span>
                                  <Show when={changed()}>
                                    <span data-sd-pm-delta={allowed() ? "grant" : "revoke"} aria-hidden="true" />
                                  </Show>
                                </Toggle>
                              </td>
                            )
                          }}
                        </For>
                      </tr>
                    )}
                  </For>
                </>
              )}
            </For>
          </tbody>
        </table>
      </div>
      <Show when={changes().length > 0}>
        <section data-slot="permission-matrix-review" aria-label="Staged changes">
          <div data-sd-pm-review-bar="">
            <div data-sd-pm-review-status="">
              <span data-sd-pm-review-count="">
                <AnimatedNumber value={changes().length} label="Staged change count" /> staged
              </span>
              <span data-sd-pm-review-split="">
                <span data-sd-pm-split-grant="">+{grants()} grants</span>
                <span data-sd-pm-split-revoke="">−{changes().length - grants()} revokes</span>
              </span>
            </div>
            <div data-sd-pm-review-actions="">
              <Button size="sm" variant="ghost" disabled={pending()} onClick={discard}>
                Discard changes
              </Button>
              <Toggle
                size="sm"
                variant="outline"
                pressed={review()}
                onPressedChange={setReview}
                aria-label="Review changes"
              >
                Review
              </Toggle>
              <Button size="sm" disabled={!review() || pending()} onClick={apply}>
                {props.applyLabel ?? "Apply changes"}
              </Button>
            </div>
          </div>
          <Show when={review()}>
            <ul data-sd-pm-diff-list="">
              <For each={changes()} keyed={(change) => `${change.roleId}:${change.permissionId}`}>
                {(change) => (
                  <li data-sd-pm-diff-item="">
                    <span data-sd-pm-diff-copy="">
                      <span data-sd-pm-diff-role="">{change().roleName}</span>
                      <span data-sd-pm-diff-perm="">{change().permissionLabel}</span>
                      <span data-sd-pm-diff-state="" data-change={change().after ? "grant" : "revoke"}>
                        {change().after ? "Grant" : "Revoke"}
                      </span>
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Undo ${change().roleName}: ${change().permissionLabel}`}
                      disabled={pending()}
                      onClick={() => {
                        const role = props.roles.find((item) => item.id === change().roleId)
                        const permission = props.permissions.find((item) => item.id === change().permissionId)
                        if (role && permission) stage(role, permission, change().before)
                      }}
                    >
                      Undo
                    </Button>
                  </li>
                )}
              </For>
            </ul>
          </Show>
        </section>
      </Show>
      <Show when={notice()}>
        <div data-slot="permission-matrix-notice" role="status">
          {notice()}
          <Button size="sm" variant="ghost" aria-label="Dismiss notice" onClick={() => setNotice("")}>
            Dismiss
          </Button>
        </div>
      </Show>
    </section>
  )
}
