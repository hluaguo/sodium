"use client"
import { type ComponentProps } from "react"
import { Avatar as AvatarPrimitive, AvatarFallback, AvatarImage } from "@ui-sdk/react/avatar"
import "./avatar.css"

type AvatarProps = ComponentProps<typeof AvatarPrimitive> & {
  size?: "sm" | "md" | "lg"
  shape?: "circle" | "square"
}

function Avatar({ size = "md", shape = "circle", ...props }: AvatarProps) {
  return <AvatarPrimitive data-size={size} data-shape={shape} {...props} />
}

type AvatarGroupProps = ComponentProps<"div"> & {
  label: string
}

function AvatarGroup({ label, ...props }: AvatarGroupProps) {
  return <div role="group" aria-label={label} data-slot="avatar-group" {...props} />
}

export { Avatar, AvatarFallback, AvatarGroup, AvatarImage }
export type { AvatarGroupProps, AvatarProps }
