"use client"
import { useState, useEffect, useRef } from "react"
import { Button } from "@ui-sdk/react/button"
import { Input } from "./input"
import "./inline-search.css"

export type InlineSearchProps = {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  label?: string
  placeholder?: string
  matchCount?: number
  totalCount?: number
}

export function InlineSearch(props: InlineSearchProps) {
  const [local, setLocal] = useState(props.defaultValue ?? "")
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const value = () => props.value ?? local
  const change = (next: string) => {
    setLocal(next)
    props.onValueChange?.(next)
  }
  const expand = () => {
    setOpen(true)
    requestAnimationFrame(() => root.current?.querySelector("input")?.focus())
  }
  const collapse = () => {
    change("")
    setOpen(false)
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("[data-sd-search-trigger]")?.focus())
  }
  useEffect(() => {
    const doc = root.current?.ownerDocument
    const shortcut = (event: KeyboardEvent) => {
      const target = event.target as Element | null
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.key !== "/" ||
        target?.closest("input, textarea, select, [contenteditable]:not([contenteditable=false]), [role=textbox]")
      )
        return
      const bounds = root.current?.getBoundingClientRect()
      if (
        !bounds ||
        bounds.width === 0 ||
        bounds.height === 0 ||
        bounds.bottom <= 0 ||
        bounds.top >= (doc?.defaultView?.innerHeight ?? 0)
      )
        return
      event.preventDefault()
      expand()
    }
    doc?.addEventListener("keydown", shortcut)
    return () => doc?.removeEventListener("keydown", shortcut)
  }, [])
  return (
    <div
      ref={root}
      data-slot="inline-search"
      data-open={open ? "" : undefined}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.preventDefault()
          event.stopPropagation()
          collapse()
        }
      }}
    >
      <Button
        data-sd-search-trigger=""
        inert={open}
        aria-hidden={open ? "true" : undefined}
        aria-label={`Open ${props.label ?? "search"}`}
        onClick={expand}
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="7" cy="7" r="4" />
          <path d="m10 10 3 3" />
        </svg>
        <kbd aria-hidden="true">/</kbd>
      </Button>

      <div data-sd-search-field="" inert={!open} aria-hidden={open ? undefined : "true"}>
        <Input
          type="search"
          aria-label={props.label ?? "Search"}
          placeholder={props.placeholder ?? "Search…"}
          value={value()}
          onValueChange={change}
        />
        <span data-sd-search-count="" role="status">
          {props.matchCount !== undefined && props.totalCount !== undefined
            ? `${props.matchCount} / ${props.totalCount}`
            : ""}
        </span>
        <Button
          data-sd-search-clear=""
          aria-label="Clear search"
          disabled={!value()}
          onClick={() => {
            change("")
            root.current?.querySelector("input")?.focus()
          }}
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="m4.5 4.5 7 7m0-7-7 7" />
          </svg>
        </Button>
        <Button data-sd-search-close="" aria-label="Close search" onClick={collapse}>
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m6 4 4 4-4 4" />
          </svg>
        </Button>
      </div>
    </div>
  )
}
