"use client"
import { useLayoutEffect, useRef, useState } from "react"
import { trackTraySurface, trayPath, type MorphTrayProps, type MorphTrayAction } from "@/lib/sodium-morph-tray"
import { Button } from "./button"
import "./morph-tray.css"

export type { MorphTrayProps, MorphTrayView, MorphTrayItem, MorphTrayAction } from "@/lib/sodium-morph-tray"

function Chevron(props: { back?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={props.back ? "m10 4-4 4 4 4" : "m6 4 4 4-4 4"} />
    </svg>
  )
}

export function MorphTray(props: MorphTrayProps) {
  const [local, setLocal] = useState(props.defaultView)
  const [history, setHistory] = useState<string[]>([])
  const [status, setStatus] = useState("")
  const title = useRef<HTMLHeadingElement>(null)
  const path = trayPath(props.views, props.view ?? local, history)
  if (path !== history) setHistory(path)
  const active = props.views.find((view) => view.id === path.at(-1))
  const parent = path.at(-2)
  const tray = useRef<HTMLElement>(null)
  const hasActive = !!active
  useLayoutEffect(() => (tray.current ? trackTraySurface(tray.current) : undefined), [hasActive])

  function navigate(id: string, message = "") {
    setStatus(message)
    title.current?.focus({ preventScroll: true })
    if (props.view === undefined) setLocal(id)
    props.onViewChange?.(id)
  }

  function complete(action: MorphTrayAction) {
    props.onComplete?.(action.id, action.detail)
    navigate(path[0], action.status ?? "Done")
  }

  if (!active) return null
  return (
    <section
      ref={tray}
      data-slot="morph-tray"
      data-sodium-block=""
      data-state={active.id}
      aria-label={props.views.find((view) => view.id === path[0])?.title}
      onKeyDown={(event) => {
        if (event.key === "Escape" && parent && !event.defaultPrevented) {
          event.preventDefault()
          event.stopPropagation()
          navigate(parent)
        }
      }}
    >
      <div data-sd-tray-surface="" aria-hidden="true" />
      <header data-sd-tray-header="">
        <h2 data-slot="morph-tray-title" tabIndex={-1} ref={title}>
          {active.title}
        </h2>
        {parent && (
          <Button data-sd-tray-back="" variant="ghost" size="sm" onClick={() => navigate(parent)}>
            <Chevron back />
            Back
          </Button>
        )}
      </header>
      <div data-sd-tray-stage="">
        {props.views.map((view) => (
          <div
            key={view.id}
            data-sd-tray-panel={view.id}
            data-ancestor={path.includes(view.id) ? "" : undefined}
            inert={view.id !== active.id}
            aria-hidden={view.id !== active.id ? "true" : undefined}
          >
            {view.description && <p data-sd-tray-description="">{view.description}</p>}
            {view.items?.map((item) => (
              <Button
                key={item.view}
                data-sd-tray-row=""
                variant="ghost"
                disabled={!props.views.some((next) => next.id === item.view)}
                onClick={() => navigate(item.view)}
              >
                <span>{item.label}</span>
                <Chevron />
              </Button>
            ))}
            {view.confirmAction && (
              <Button
                data-sd-tray-confirm=""
                variant={view.tone === "danger" ? "danger" : "primary"}
                onClick={() => complete(view.confirmAction!)}
              >
                {view.confirmAction.label}
              </Button>
            )}
          </div>
        ))}
      </div>
      <p data-sd-tray-status="" role="status">
        {parent ? "" : status}
      </p>
    </section>
  )
}
