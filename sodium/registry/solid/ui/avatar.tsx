import { omit } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Avatar as AvatarPrimitive, AvatarFallback, AvatarImage } from "@ui-sdk/solid/avatar"
import "./avatar.css"

type AvatarProps = Parameters<typeof AvatarPrimitive>[0] & {
  size?: "sm" | "md" | "lg"
  shape?: "circle" | "square"
}

function Avatar(props: AvatarProps) {
  const rest = omit(props, "size", "shape")
  return <AvatarPrimitive data-size={props.size ?? "md"} data-shape={props.shape ?? "circle"} {...rest} />
}

type AvatarGroupProps = JSX.HTMLAttributes<HTMLDivElement> & {
  label: string
}

function AvatarGroup(props: AvatarGroupProps) {
  const rest = omit(props, "label")
  return <div role="group" aria-label={props.label} data-slot="avatar-group" {...rest} />
}

export { Avatar, AvatarFallback, AvatarGroup, AvatarImage }
export type { AvatarGroupProps, AvatarProps }
