import type { JSX } from "@solidjs/web"
import { omit } from "solid-js"
import { Toggle } from "./toggle"
import "./dog-ear-bookmark.css"

export type DogEarBookmarkProps = Pick<
  Parameters<typeof Toggle>[0],
  "pressed" | "defaultPressed" | "onPressedChange" | "disabled" | "title"
> & {
  "aria-label": string
  children: JSX.Element
  style?: JSX.CSSProperties
}

function Bookmark() {
  return (
    <svg viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
      <path d="M4.5 17.5V4.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v13L10 14z" />
    </svg>
  )
}

export function DogEarBookmark(props: DogEarBookmarkProps) {
  const toggle = omit(props, "children", "style")
  return (
    <div data-slot="dog-ear-bookmark" style={props.style}>
      <div data-slot="dog-ear-sheet">{props.children}</div>
      <Toggle {...toggle} data-sd-dog-ear="">
        <span data-sd-ear-front="" aria-hidden="true">
          <Bookmark />
        </span>
        <span data-sd-ear-back="" aria-hidden="true">
          <Bookmark />
        </span>
      </Toggle>
    </div>
  )
}
