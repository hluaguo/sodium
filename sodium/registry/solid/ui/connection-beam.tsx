import { createMemo, createSignal, For, Show, onSettled } from "solid-js"
import {
  BEAM_VIEWBOX,
  layoutConnectionDiagram,
  type ConnectionBeamProps,
  type ConnectionDirection,
  type ConnectionRoute,
} from "@/lib/sodium-connection-beam"
import { observeMotion } from "@/lib/sodium-ambient-motion"
import { Button } from "./button"
import "./connection-beam.css"

export type {
  ConnectionBeamProps,
  ConnectionDirection,
  ConnectionNode,
  ConnectionRoute,
} from "@/lib/sodium-connection-beam"

export function ConnectionBeam(props: ConnectionBeamProps) {
  const diagram = createMemo(() => layoutConnectionDiagram(props.sources, props.hub, props.targets))
  const [direction, setDirection] = createSignal<ConnectionDirection>("forward")
  const [paused, setPaused] = createSignal(false)
  const [sourceId, setSourceId] = createSignal<string>()
  const [targetId, setTargetId] = createSignal<string>()
  const source = createMemo(() => props.sources.find((node) => node.id === sourceId()) ?? props.sources[0])
  const target = createMemo(() => props.targets.find((node) => node.id === targetId()) ?? props.targets[0])
  const readout = createMemo(() => {
    const nodes = [source(), props.hub, target()].filter((node) => node != null)
    return (direction() === "forward" ? nodes : nodes.reverse()).map((node) => node.label).join(" → ")
  })

  function active(route: ConnectionRoute) {
    return route.node.id === (route.side === "source" ? source() : target())?.id
  }

  function select(route: ConnectionRoute) {
    if (route.side === "source") setSourceId(route.node.id)
    else setTargetId(route.node.id)
  }

  let root!: HTMLElement
  onSettled(() => observeMotion(root))
  return (
    <section
      ref={root}
      data-slot="connection-beam"
      data-sodium-block=""
      aria-label={props.label ?? "Signal routing"}
      data-direction={direction()}
      data-paused={paused() ? "" : undefined}
    >
      <div data-sd-beam-bar="">
        <span data-sd-beam-title="">{props.label ?? "Signal routing"}</span>
        <div data-sd-beam-controls="" role="group" aria-label="Signal flow">
          <For each={["forward", "reverse"] as const}>
            {(flow) => (
              <Button
                size="sm"
                variant={direction() === flow ? "secondary" : "ghost"}
                aria-pressed={direction() === flow ? "true" : "false"}
                onClick={() => setDirection(flow)}
              >
                {flow === "forward" ? "Forward" : "Reverse"}
              </Button>
            )}
          </For>
          <Button data-sd-beam-playback="" size="sm" variant="outline" onClick={() => setPaused((value) => !value)}>
            {paused() ? "Play" : "Pause"}
          </Button>
        </div>
      </div>
      <div data-sd-beam-diagram="" style={{ "--beam-rows": diagram().rows }}>
        <For each={diagram().columns}>
          {(column) => (
            <div
              data-sd-beam-column={column.side}
              role="group"
              aria-label={column.side === "source" ? "Sources" : "Targets"}
            >
              <For each={column.routes}>
                {(route) => (
                  <Button
                    size="sm"
                    variant="ghost"
                    data-sd-beam-node=""
                    aria-pressed={active(route) ? "true" : "false"}
                    onFocus={() => select(route)}
                    onClick={() => select(route)}
                  >
                    <span>{route.node.label}</span>
                  </Button>
                )}
              </For>
            </div>
          )}
        </For>
        <div data-sd-beam-tracks="">
          <svg
            aria-hidden="true"
            viewBox={BEAM_VIEWBOX}
            preserveAspectRatio="none"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <For each={diagram().routes}>
              {(route) => (
                <g data-sd-beam-track="" data-side={route.side} data-active={active(route) ? "" : undefined}>
                  <path d={route.d} vector-effect="non-scaling-stroke" />
                  <Show when={active(route)}>
                    <path
                      data-sd-beam-marker=""
                      d="M -8 0 H 0 M -4 -4 L 0 0 L -4 4"
                      style={{ "offset-path": `path("${route.d}")` }}
                      vector-effect="non-scaling-stroke"
                    />
                  </Show>
                </g>
              )}
            </For>
          </svg>
          <div data-sd-beam-hub="">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M3 6h4l5 6h9M3 18h4l5-6M17 8l4 4-4 4" />
            </svg>
            <span>{diagram().hub.label}</span>
          </div>
        </div>
      </div>
      <output data-sd-beam-readout="" aria-label="Active route">
        {readout()}
      </output>
    </section>
  )
}
