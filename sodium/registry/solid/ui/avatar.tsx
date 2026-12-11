import { createMemo, createSignal, For, omit, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Avatar as AvatarPrimitive, AvatarFallback, AvatarImage } from "@ui-sdk/solid/avatar"
import { Toggle } from "@ui-sdk/solid/toggle"
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@ui-sdk/solid/popover"
import "./avatar.css"

type AvatarProps = Parameters<typeof AvatarPrimitive>[0] & {
  size?: "sm" | "md" | "lg"
  /** `"circle"` (default) or `"square"` for teams and workspaces. */
  shape?: "circle" | "square"
}

/** An image with a fallback that shows while it loads or if it fails. */
function Avatar(props: AvatarProps) {
  const rest = omit(props, "size", "shape")
  return <AvatarPrimitive data-size={props.size ?? "md"} data-shape={props.shape ?? "circle"} {...rest} />
}

type AvatarGroupProps = JSX.HTMLAttributes<HTMLDivElement> & {
  /** Names the group, like `"Reviewers"`. */
  label: string
}

/** Overlapping avatars, named as one group. End with an avatar like `+3` for the rest. */
function AvatarGroup(props: AvatarGroupProps) {
  const rest = omit(props, "label")
  return <div role="group" aria-label={props.label} data-slot="avatar-group" {...rest} />
}

type CollaboratorAvatar = {
  id: string
  name: string
  initials?: string
  src?: string
  presence: "online" | "away" | "offline"
}

type CollaboratorAvatarGroupProps = {
  label?: string
  collaborators: readonly CollaboratorAvatar[]
  /** Number of faces shown before the overflow popover. */
  maxVisible?: number
  /** The collaborator being followed, or null. */
  value?: string | null
  /** Optional; omit for a read-only presence group. */
  onValueChange?: (id: string | null) => void
}

const presenceLabels = { online: "Online", away: "Away", offline: "Offline" } as const

function CollaboratorFace(props: { person: CollaboratorAvatar }) {
  const initials = () =>
    props.person.initials ??
    props.person.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => Array.from(part)[0] ?? "")
      .join("")
      .toUpperCase()
  return (
    <span data-sd-collaborator-face="" aria-hidden="true">
      <Avatar>
        <Show when={props.person.src}>
          <AvatarImage src={props.person.src!} alt="" />
        </Show>
        <AvatarFallback>{initials()}</AvatarFallback>
      </Avatar>
      <span data-sd-collaborator-presence={props.person.presence} />
    </span>
  )
}

function CollaboratorItem(props: {
  person: CollaboratorAvatar
  selected: boolean
  onFollow?: (id: string | null) => void
  row?: boolean
}) {
  const label = () => `${props.person.name}, ${presenceLabels[props.person.presence]}`
  return (
    <Show
      when={props.onFollow}
      fallback={
        <span
          data-sd-collaborator-trigger=""
          data-row={props.row ? "" : undefined}
          role={props.row ? undefined : "img"}
          aria-label={props.row ? undefined : label()}
          title={props.row ? undefined : label()}
          data-active={props.selected ? "" : undefined}
        >
          <CollaboratorFace person={props.person} />
          <Show when={props.row}>
            <span data-sd-collaborator-name="">
              <strong>{props.person.name}</strong>
              <span>{presenceLabels[props.person.presence]}</span>
            </span>
          </Show>
        </span>
      }
    >
      <Toggle
        data-sd-collaborator-trigger=""
        data-row={props.row ? "" : undefined}
        aria-label={`Follow ${label()}`}
        title={props.row ? undefined : label()}
        pressed={props.selected}
        disabled={props.person.presence === "offline" && !props.selected}
        onPressedChange={(pressed) => props.onFollow?.(pressed ? props.person.id : null)}
      >
        <CollaboratorFace person={props.person} />
        <Show when={props.row}>
          <span data-sd-collaborator-name="" aria-hidden="true">
            <strong>{props.person.name}</strong>
            <span>{presenceLabels[props.person.presence]}</span>
          </span>
          <span data-sd-collaborator-check="" aria-hidden="true">
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="m3.5 8 3 3 6-6" />
            </svg>
          </span>
        </Show>
      </Toggle>
    </Show>
  )
}

/** Presence with optional controlled single-follow selection and a compact overflow list. */
function CollaboratorAvatarGroup(props: CollaboratorAvatarGroupProps) {
  const [open, setOpen] = createSignal(false)
  const limit = () => Math.max(1, Math.floor(Number.isFinite(props.maxVisible) ? props.maxVisible! : 3))
  const visible = createMemo(() => props.collaborators.slice(0, limit()))
  const hidden = createMemo(() => props.collaborators.slice(limit()))
  const selected = () => props.collaborators.find((person) => person.id === props.value)
  const hiddenSelected = () => hidden().some((person) => person.id === props.value)
  return (
    <div data-slot="collaborator-avatar-group">
      <AvatarGroup label={props.label ?? "Collaborators"} data-sd-collaborator-group="">
        <For each={visible()}>
          {(person) => (
            <CollaboratorItem person={person} selected={person.id === props.value} onFollow={props.onValueChange} />
          )}
        </For>
        <Show when={hidden().length > 0}>
          <Popover open={open()} onOpenChange={setOpen}>
            <PopoverTrigger
              data-sd-collaborator-overflow=""
              aria-label={`Show ${hidden().length} more collaborators`}
              data-active={hiddenSelected() ? "" : undefined}
            >
              <Avatar aria-hidden="true">
                <AvatarFallback>+{hidden().length}</AvatarFallback>
              </Avatar>
            </PopoverTrigger>
            <PopoverContent data-sd-collaborator-panel="" sideOffset={8} align="end">
              <PopoverTitle>More collaborators</PopoverTitle>
              <ul data-sd-collaborator-list="">
                <For each={hidden()}>
                  {(person) => (
                    <li>
                      <CollaboratorItem
                        person={person}
                        row
                        selected={person.id === props.value}
                        onFollow={
                          props.onValueChange
                            ? (id) => {
                                props.onValueChange?.(id)
                                setOpen(false)
                              }
                            : undefined
                        }
                      />
                    </li>
                  )}
                </For>
              </ul>
            </PopoverContent>
          </Popover>
        </Show>
        <Show when={props.collaborators.length === 0}>
          <span data-sd-collaborator-empty="">No collaborators</span>
        </Show>
      </AvatarGroup>
      <Show when={props.onValueChange || selected()}>
        <span data-sd-collaborator-following="" aria-live="polite">
          <Show when={selected()} fallback="Not following anyone">
            <span>Following </span>
            <strong>{selected()!.name}</strong>
            <span> · {presenceLabels[selected()!.presence]}</span>
          </Show>
        </span>
      </Show>
    </div>
  )
}

export { Avatar, AvatarFallback, AvatarGroup, AvatarImage, CollaboratorAvatarGroup }
export type { AvatarGroupProps, AvatarProps, CollaboratorAvatar, CollaboratorAvatarGroupProps }
