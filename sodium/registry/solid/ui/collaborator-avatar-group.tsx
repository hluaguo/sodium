import { createMemo, createSignal, For, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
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
export type CollaboratorAvatarGroupProps = CollaboratorGroupOptions<JSX.Element>

function CollaboratorFace(props: {
  person: CollaboratorAvatar
  renderAvatar?: CollaboratorAvatarGroupProps["renderAvatar"]
}) {
  return (
    <span data-sd-collaborator-face="" aria-hidden="true">
      {props.renderAvatar?.(props.person, collaboratorInitials(props.person)) ?? (
        <Avatar>
          <Show when={props.person.src}>
            <AvatarImage src={props.person.src!} alt="" />
          </Show>
          <AvatarFallback>{collaboratorInitials(props.person)}</AvatarFallback>
        </Avatar>
      )}
      <span data-sd-collaborator-presence={props.person.presence} />
    </span>
  )
}

function CollaboratorItem(props: {
  person: CollaboratorAvatar
  renderAvatar?: CollaboratorAvatarGroupProps["renderAvatar"]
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
          <CollaboratorFace renderAvatar={props.renderAvatar} person={props.person} />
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
        <CollaboratorFace renderAvatar={props.renderAvatar} person={props.person} />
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

export function CollaboratorAvatarGroup(props: CollaboratorAvatarGroupProps) {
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
            <CollaboratorItem
              renderAvatar={props.renderAvatar}
              person={person}
              selected={person.id === props.value}
              onFollow={props.onValueChange}
            />
          )}
        </For>
        <Show when={hidden().length > 0}>
          <Popover open={open()} onOpenChange={setOpen}>
            <PopoverTrigger
              data-sd-collaborator-overflow=""
              aria-label={overflowLabel(hidden().length)}
              data-active={hiddenSelected() ? "" : undefined}
            >
              <Avatar aria-hidden="true">
                <AvatarFallback>+{hidden().length}</AvatarFallback>
              </Avatar>
            </PopoverTrigger>
            <PopoverContent data-sd-collaborator-panel="" align="end">
              <PopoverTitle>More collaborators</PopoverTitle>
              <ul data-sd-collaborator-list="">
                <For each={hidden()}>
                  {(person) => (
                    <li>
                      <CollaboratorItem
                        renderAvatar={props.renderAvatar}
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
