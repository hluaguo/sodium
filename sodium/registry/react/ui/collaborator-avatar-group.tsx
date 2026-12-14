"use client"
import { useState, type ReactNode } from "react"
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "./avatar"
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover"
import { Toggle } from "./toggle"
import {
  collaboratorInitials,
  presenceLabels,
  type CollaboratorAvatar,
  overflowLabel,
  type CollaboratorGroupOptions,
} from "@/lib/sodium-collaborator-avatar-group"
import "./collaborator-avatar-group.css"

export type { CollaboratorAvatar }
export type CollaboratorAvatarGroupProps = CollaboratorGroupOptions<ReactNode>

function CollaboratorFace({
  person,
  renderAvatar,
}: {
  person: CollaboratorAvatar
  renderAvatar?: CollaboratorAvatarGroupProps["renderAvatar"]
}) {
  return (
    <span data-sd-collaborator-face="" aria-hidden="true">
      {renderAvatar?.(person, collaboratorInitials(person)) ?? (
        <Avatar>
          {person.src && <AvatarImage src={person.src} alt="" />}
          <AvatarFallback>{collaboratorInitials(person)}</AvatarFallback>
        </Avatar>
      )}
      <span data-sd-collaborator-presence={person.presence} />
    </span>
  )
}

function CollaboratorItem({
  person,
  renderAvatar,
  selected,
  onFollow,
  row,
}: {
  person: CollaboratorAvatar
  renderAvatar?: CollaboratorAvatarGroupProps["renderAvatar"]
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
        <CollaboratorFace renderAvatar={renderAvatar} person={person} />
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
      <CollaboratorFace renderAvatar={renderAvatar} person={person} />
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

export function CollaboratorAvatarGroup({
  label,
  collaborators,
  renderAvatar,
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
          <CollaboratorItem
            renderAvatar={renderAvatar}
            key={person.id}
            person={person}
            selected={person.id === value}
            onFollow={onValueChange}
          />
        ))}
        {hidden.length > 0 && (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
              data-sd-collaborator-overflow=""
              aria-label={overflowLabel(hidden.length)}
              data-active={hiddenSelected ? "" : undefined}
            >
              <Avatar aria-hidden="true">
                <AvatarFallback>+{hidden.length}</AvatarFallback>
              </Avatar>
            </PopoverTrigger>
            <PopoverContent data-sd-collaborator-panel="" align="end">
              <PopoverTitle>More collaborators</PopoverTitle>
              <ul data-sd-collaborator-list="">
                {hidden.map((person) => (
                  <li key={person.id}>
                    <CollaboratorItem
                      renderAvatar={renderAvatar}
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
