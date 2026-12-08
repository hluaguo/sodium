"use client"
import { useRef, useState } from "react"
import { Button } from "./button"
import { Toggle } from "./toggle"
import { Input } from "./input"
import {
  morphActions,
  morphActionLabel,
  type MorphBarAction,
  type MorphBarItem,
  type MorphBarMode,
} from "@/lib/sodium-morph-bar"
import { flipKeyed } from "@/lib/sodium-flip"
import "./morph-bar.css"

export type { MorphBarItem, MorphBarAction, MorphBarMode } from "@/lib/sodium-morph-bar"
export type MorphBarProps = {
  items: MorphBarItem[]
  defaultSelected?: string[]
  selected?: string[]
  onSelectionChange?: (ids: string[]) => void
  onAction?: (action: MorphBarAction, ids: string[], note: string) => void
}

export function MorphBar(props: MorphBarProps) {
  const [internal, setInternal] = useState<string[]>()
  const [mode, setMode] = useState<MorphBarMode>("summary")
  const [note, setNote] = useState("")
  const [result, setResult] = useState("")
  const selected = (props.selected ?? internal ?? props.defaultSelected ?? []).filter((id) =>
    props.items.some((item) => item.id === id),
  )
  const currentMode = selected.length ? mode : "summary"
  const shell = useRef<HTMLDivElement>(null)
  const changeMode = (next: MorphBarMode) => {
    if (mode === next) return
    flipKeyed(
      shell.current,
      "[data-sd-morph-summary]",
      "data-sd-morph-summary",
      () => {
        setMode(next)
        return true
      },
      { scale: true },
    )
  }
  const select = (id: string) => {
    const next = selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id]
    if (props.selected === undefined) setInternal(next)
    props.onSelectionChange?.(next)
    if (!next.length) changeMode("summary")
    setResult("")
  }
  const finish = (action: MorphBarAction) => {
    props.onAction?.(action, selected, note.trim())
    setResult(morphActionLabel(action) + " · " + selected.length + " items")
    changeMode("summary")
  }
  return (
    <section data-slot="morph-bar" data-sodium-block="" data-state={currentMode} aria-label="Batch actions">
      <div data-sd-morph-heading="">
        <strong>Documents</strong>
        <span>{props.items.length} items</span>
      </div>
      <div data-sd-morph-list="">
        {props.items.map((item) => (
          <Toggle
            key={item.id}
            data-sd-morph-row=""
            aria-label={item.label}
            pressed={selected.includes(item.id)}
            onPressedChange={() => select(item.id)}
          >
            <span data-sd-morph-check="" aria-hidden="true">
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m4 8 3 3 5-6" />
              </svg>
            </span>
            <span data-sd-morph-row-label="">{item.label}</span>
            <span data-sd-morph-detail="">{item.detail}</span>
          </Toggle>
        ))}
      </div>
      <div data-sd-morph-stage="">
        <div ref={shell} data-sd-morph-shell="" data-expanded={currentMode}>
          <div data-sd-morph-content="">
            <div
              data-sd-morph-panel=""
              data-sd-morph-actions=""
              inert={currentMode !== "actions"}
              aria-hidden={currentMode === "actions" ? undefined : "true"}
            >
              {morphActions.map((action) => (
                <Button
                  key={action}
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setNote("")
                    changeMode(action)
                  }}
                >
                  {morphActionLabel(action)}
                </Button>
              ))}
            </div>
            {morphActions.map((action) => (
              <div
                key={action}
                data-sd-morph-panel=""
                data-sd-morph-composer=""
                inert={currentMode !== action}
                aria-hidden={currentMode === action ? undefined : "true"}
              >
                <strong>
                  {action === "archive"
                    ? "Archive selected documents?"
                    : action === "tag"
                      ? "Add a tag"
                      : "Share selected documents"}
                </strong>
                {action !== "archive" && (
                  <Input
                    aria-label="Action note"
                    placeholder={action === "tag" ? "Tag name" : "Optional note"}
                    value={note}
                    onValueChange={setNote}
                  />
                )}
                <div data-sd-morph-actions="">
                  <Button size="sm" variant="ghost" onClick={() => changeMode("actions")}>
                    Cancel
                  </Button>
                  <Button size="sm" disabled={action === "tag" && !note.trim()} onClick={() => finish(action)}>
                    Confirm
                  </Button>
                </div>
              </div>
            ))}
            <Button
              data-sd-morph-summary="summary"
              size="sm"
              variant="ghost"
              disabled={!selected.length}
              aria-label="Selection actions"
              aria-expanded={currentMode !== "summary" ? "true" : "false"}
              onClick={() => changeMode(currentMode === "summary" ? "actions" : "summary")}
            >
              <span>{selected.length} selected</span>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m4 10 4-4 4 4" />
              </svg>
            </Button>
          </div>
        </div>
      </div>
      <p data-sd-morph-result="" role="status">
        {result}
      </p>
    </section>
  )
}
