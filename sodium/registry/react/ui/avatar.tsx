"use client"
import { useState, type ComponentProps } from "react"
import { Avatar as AvatarPrimitive, AvatarFallback, AvatarImage } from "@ui-sdk/react/avatar"
import { Toggle } from "@ui-sdk/react/toggle"
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@ui-sdk/react/popover"
import "./avatar.css"

type AvatarProps = ComponentProps<typeof AvatarPrimitive> & {
  size?: "sm" | "md" | "lg"
  /** `"circle"` (default) or `"square"` for teams and workspaces. */
  shape?: "circle" | "square"
}

/** An image with a fallback that shows while it loads or if it fails. */
function Avatar({ size = "md", shape = "circle", ...props }: AvatarProps) {
  return <AvatarPrimitive data-size={size} data-shape={shape} {...props} />
}

type AvatarGroupProps = ComponentProps<"div"> & {
  /** Names the group, like `"Reviewers"`. */
  label: string
}

/** Overlapping avatars, named as one group. End with an avatar like `+3` for the rest. */
function AvatarGroup({ label, ...props }: AvatarGroupProps) {
  return <div role="group" aria-label={label} data-slot="avatar-group" {...props} />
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

function CollaboratorFace({ person }: { person: CollaboratorAvatar }) {
  const initials =
    person.initials ??
    person.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => Array.from(part)[0] ?? "")
      .join("")
      .toUpperCase()
  return (
    <span data-sd-collaborator-face="" aria-hidden="true">
      <Avatar>
        {person.src && <AvatarImage src={person.src} alt="" />}
        <AvatarFallback>{initials}</AvatarFallback>
      </Avatar>
      <span data-sd-collaborator-presence={person.presence} />
    </span>
  )
}

function CollaboratorItem({
  person,
  selected,
  onFollow,
  row,
}: {
  person: CollaboratorAvatar
  selected: boolean
  onFollow?: (id: string | null) => void
  row?: boolean
}) {
  const label = `${person.name}, ${presenceLabels[person.presence]}`
  if (!onFollow) {
    return (
      <span
        data-sd-collaborator-trigger=""
        data-row={row ? "" : undefined}
        role={row ? undefined : "img"}
        aria-label={row ? undefined : label}
        title={row ? undefined : label}
        data-active={selected ? "" : undefined}
      >
        <CollaboratorFace person={person} />
        {row && (
          <span data-sd-collaborator-name="">
            <strong>{person.name}</strong>
            <span>{presenceLabels[person.presence]}</span>
          </span>
        )}
      </span>
    )
  }
  return (
    <Toggle
      data-sd-collaborator-trigger=""
      data-row={row ? "" : undefined}
      aria-label={`Follow ${label}`}
      title={row ? undefined : label}
      pressed={selected}
      disabled={person.presence === "offline" && !selected}
      onPressedChange={(pressed) => onFollow(pressed ? person.id : null)}
    >
      <CollaboratorFace person={person} />
      {row && (
        <>
          <span data-sd-collaborator-name="" aria-hidden="true">
            <strong>{person.name}</strong>
            <span>{presenceLabels[person.presence]}</span>
          </span>
          <span data-sd-collaborator-check="" aria-hidden="true">
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m3.5 8 3 3 6-6" />
            </svg>
          </span>
        </>
      )}
    </Toggle>
  )
}

/** Presence with optional controlled single-follow selection and a compact overflow list. */
function CollaboratorAvatarGroup({
  label,
  collaborators,
  maxVisible,
  value,
  onValueChange,
}: CollaboratorAvatarGroupProps) {
  const [open, setOpen] = useState(false)
  const limit = Math.max(1, Math.floor(Number.isFinite(maxVisible) ? maxVisible! : 3))
  const visible = collaborators.slice(0, limit)
  const hidden = collaborators.slice(limit)
  const selected = collaborators.find((person) => person.id === value)
  const hiddenSelected = hidden.some((person) => person.id === value)
  return (
    <div data-slot="collaborator-avatar-group">
      <AvatarGroup label={label ?? "Collaborators"} data-sd-collaborator-group="">
        {visible.map((person) => (
          <CollaboratorItem key={person.id} person={person} selected={person.id === value} onFollow={onValueChange} />
        ))}
        {hidden.length > 0 && (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
              data-sd-collaborator-overflow=""
              aria-label={`Show ${hidden.length} more collaborators`}
              data-active={hiddenSelected ? "" : undefined}
            >
              <Avatar aria-hidden="true">
                <AvatarFallback>+{hidden.length}</AvatarFallback>
              </Avatar>
            </PopoverTrigger>
            <PopoverContent data-sd-collaborator-panel="" sideOffset={8} align="end">
              <PopoverTitle>More collaborators</PopoverTitle>
              <ul data-sd-collaborator-list="">
                {hidden.map((person) => (
                  <li key={person.id}>
                    <CollaboratorItem
                      person={person}
                      row
                      selected={person.id === value}
                      onFollow={
                        onValueChange
                          ? (id) => {
                              onValueChange(id)
                              setOpen(false)
                            }
                          : undefined
                      }
                    />
                  </li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>
        )}
        {collaborators.length === 0 && <span data-sd-collaborator-empty="">No collaborators</span>}
      </AvatarGroup>
      {(onValueChange || selected) && (
        <span data-sd-collaborator-following="" aria-live="polite">
          {selected ? (
            <>
              <span>Following </span>
              <strong>{selected.name}</strong>
              <span> · {presenceLabels[selected.presence]}</span>
            </>
          ) : (
            "Not following anyone"
          )}
        </span>
      )}
    </div>
  )
}

export { Avatar, AvatarFallback, AvatarGroup, AvatarImage, CollaboratorAvatarGroup }
export type { AvatarGroupProps, AvatarProps, CollaboratorAvatar, CollaboratorAvatarGroupProps }
