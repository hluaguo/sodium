import { omit } from "solid-js"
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

export { Avatar, AvatarFallback, AvatarImage }
export type { AvatarProps }
