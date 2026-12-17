"use client"
import type { ComponentProps, CSSProperties, ReactNode } from "react"
import { Toggle } from "./toggle"
import "./dog-ear-bookmark.css"

export type DogEarBookmarkProps = Pick<
  ComponentProps<typeof Toggle>,
  "pressed" | "defaultPressed" | "onPressedChange" | "disabled" | "title"
> & {
  "aria-label": string
  children: ReactNode
  style?: CSSProperties & { [key: `--${string}`]: string | number }
}

function Bookmark() {
  return (
    <svg viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <path d="M4.5 17.5V4.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v13L10 14z" />
    </svg>
  )
}

export function DogEarBookmark({ children, style, ...toggle }: DogEarBookmarkProps) {
  return (
    <div data-slot="dog-ear-bookmark" style={style}>
      <div data-slot="dog-ear-sheet">{children}</div>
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
