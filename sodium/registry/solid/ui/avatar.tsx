import { omit } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Avatar as AvatarPrimitive, AvatarFallback, AvatarImage } from "@ui-sdk/solid/avatar"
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

export { Avatar, AvatarFallback, AvatarGroup, AvatarImage }
export type { AvatarGroupProps, AvatarProps }
