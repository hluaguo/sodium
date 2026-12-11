"use client"
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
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
  const diagram = useMemo(
    () => layoutConnectionDiagram(props.sources, props.hub, props.targets),
    [props.sources, props.hub, props.targets],
  )
  const [direction, setDirection] = useState<ConnectionDirection>("forward")
  const [paused, setPaused] = useState(false)
  const [sourceId, setSourceId] = useState<string>()
  const [targetId, setTargetId] = useState<string>()
  const source = props.sources.find((node) => node.id === sourceId) ?? props.sources[0]
  const target = props.targets.find((node) => node.id === targetId) ?? props.targets[0]
  const nodes = [source, props.hub, target].filter((node) => node != null)
  const readout = (direction === "forward" ? nodes : nodes.reverse()).map((node) => node.label).join(" → ")

  function active(route: ConnectionRoute) {
    return route.node.id === (route.side === "source" ? source : target)?.id
  }

  function select(route: ConnectionRoute) {
    if (route.side === "source") setSourceId(route.node.id)
    else setTargetId(route.node.id)
  }

  const root = useRef<HTMLElement>(null)
  useEffect(() => (root.current ? observeMotion(root.current) : undefined), [])
  return (
    <section
      ref={root}
      data-slot="connection-beam"
      data-sodium-block=""
      aria-label={props.label ?? "Signal routing"}
      data-direction={direction}
      data-paused={paused ? "" : undefined}
    >
      <div data-sd-beam-bar="">
        <span data-sd-beam-title="">{props.label ?? "Signal routing"}</span>
        <div data-sd-beam-controls="" role="group" aria-label="Signal flow">
          {(["forward", "reverse"] as const).map((flow) => (
            <Button
              key={flow}
              size="sm"
              variant={direction === flow ? "secondary" : "ghost"}
              aria-pressed={direction === flow}
              onClick={() => setDirection(flow)}
            >
              {flow === "forward" ? "Forward" : "Reverse"}
            </Button>
          ))}
          <Button data-sd-beam-playback="" size="sm" variant="outline" onClick={() => setPaused((value) => !value)}>
            {paused ? "Play" : "Pause"}
          </Button>
        </div>
      </div>
      <div data-sd-beam-diagram="" style={{ "--beam-rows": diagram.rows } as CSSProperties}>
        {diagram.columns.map((column) => (
          <div
            key={column.side}
            data-sd-beam-column={column.side}
            role="group"
            aria-label={column.side === "source" ? "Sources" : "Targets"}
          >
            {column.routes.map((route) => (
              <Button
                key={route.node.id}
                size="sm"
                variant="ghost"
                data-sd-beam-node=""
                aria-pressed={active(route)}
                onFocus={() => select(route)}
                onClick={() => select(route)}
              >
                <span>{route.node.label}</span>
              </Button>
            ))}
          </div>
        ))}
        <div data-sd-beam-tracks="">
          <svg
            aria-hidden="true"
            viewBox={BEAM_VIEWBOX}
            preserveAspectRatio="none"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {diagram.routes.map((route) => (
              <g
                key={route.side + route.node.id}
                data-sd-beam-track=""
                data-side={route.side}
                data-active={active(route) ? "" : undefined}
              >
                <path d={route.d} vectorEffect="non-scaling-stroke" />
                {active(route) && (
                  <path
                    data-sd-beam-marker=""
                    d="M -8 0 H 0 M -4 -4 L 0 0 L -4 4"
                    style={{ offsetPath: `path("${route.d}")` }}
                    vectorEffect="non-scaling-stroke"
                  />
                )}
              </g>
            ))}
          </svg>
          <div data-sd-beam-hub="">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 6h4l5 6h9M3 18h4l5-6M17 8l4 4-4 4" />
            </svg>
            <span>{diagram.hub.label}</span>
          </div>
        </div>
      </div>
      <output data-sd-beam-readout="" aria-label="Active route">
        {readout}
      </output>
    </section>
  )
}
