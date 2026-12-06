"use client"
import type { ComponentProps } from "react"
import { Avatar as AvatarPrimitive, AvatarFallback, AvatarImage } from "@ui-sdk/react/avatar"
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

export { Avatar, AvatarFallback, AvatarImage }
export type { AvatarProps }
