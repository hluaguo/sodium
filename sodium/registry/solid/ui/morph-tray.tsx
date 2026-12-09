import { createEffect, createMemo, createSignal, For, Show } from "solid-js"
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
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d={props.back ? "m10 4-4 4 4 4" : "m6 4 4 4-4 4"} />
    </svg>
  )
}

export function MorphTray(props: MorphTrayProps) {
  const [local, setLocal] = createSignal(() => props.defaultView)
  const [status, setStatus] = createSignal("")
  const [tray, setTray] = createSignal<HTMLElement>()
  createEffect(tray, (element) => element && trackTraySurface(element))
  let title: HTMLHeadingElement | undefined
  const path = createMemo<string[]>((previous) => trayPath(props.views, props.view ?? local(), previous))
  const active = createMemo(() => props.views.find((view) => view.id === path().at(-1)))
  const parent = () => path().at(-2)

  function navigate(id: string, message = "") {
    setStatus(message)
    title?.focus({ preventScroll: true })
    if (props.view === undefined) setLocal(id)
    props.onViewChange?.(id)
  }

  function complete(action: MorphTrayAction) {
    props.onComplete?.(action.id, action.detail)
    navigate(path()[0], action.status ?? "Done")
  }

  return (
    <Show when={active()}>
      {(current) => (
        <section
          ref={setTray}
          data-slot="morph-tray"
          data-sodium-block=""
          data-state={current().id}
          aria-label={props.views.find((view) => view.id === path()[0])?.title}
          onKeyDown={(event) => {
            const back = parent()
            if (event.key === "Escape" && back && !event.defaultPrevented) {
              event.preventDefault()
              event.stopPropagation()
              navigate(back)
            }
          }}
        >
          <div data-sd-tray-surface="" aria-hidden="true" />
          <header data-sd-tray-header="">
            <h2 data-slot="morph-tray-title" tabindex={-1} ref={title}>
              {current().title}
            </h2>
            <Show when={parent()}>
              {(back) => (
                <Button data-sd-tray-back="" variant="ghost" size="sm" onClick={() => navigate(back())}>
                  <Chevron back />
                  Back
                </Button>
              )}
            </Show>
          </header>
          <div data-sd-tray-stage="">
            <For each={props.views} keyed={(view) => view.id}>
              {(view) => (
                <div
                  data-sd-tray-panel={view().id}
                  data-ancestor={path().includes(view().id) ? "" : undefined}
                  inert={view().id !== current().id}
                  aria-hidden={view().id !== current().id ? "true" : undefined}
                >
                  <Show when={view().description}>
                    <p data-sd-tray-description="">{view().description}</p>
                  </Show>
                  <For each={view().items}>
                    {(item) => (
                      <Button
                        data-sd-tray-row=""
                        variant="ghost"
                        disabled={!props.views.some((next) => next.id === item.view)}
                        onClick={() => navigate(item.view)}
                      >
                        <span>{item.label}</span>
                        <Chevron />
                      </Button>
                    )}
                  </For>
                  <Show when={view().confirmAction}>
                    {(action) => (
                      <Button
                        data-sd-tray-confirm=""
                        variant={view().tone === "danger" ? "danger" : "primary"}
                        onClick={() => complete(action())}
                      >
                        {action().label}
                      </Button>
                    )}
                  </Show>
                </div>
              )}
            </For>
          </div>
          <p data-sd-tray-status="" role="status">
            {parent() ? "" : status()}
          </p>
        </section>
      )}
    </Show>
  )
}
