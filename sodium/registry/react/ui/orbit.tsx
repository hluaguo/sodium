"use client"
import type { ReactNode, CSSProperties } from "react"
import { createParts } from "@ui-sdk/react/primitive"
import { orbitPrimitive, orbitRadius, type OrbitOptions } from "@/lib/sodium-orbit"
import { buttonAttrs } from "./button"
import "./orbit.css"

export type OrbitItem = { id: string; label: string; icon: () => ReactNode; href?: string; onSelect?: () => void }
export type OrbitRing = {
  /** Full-size radius in pixels. Allow room for the centre's half-diagonal plus an icon. */
  radius?: number
  items: OrbitItem[]
  direction?: "forward" | "reverse"
  speed?: "slow" | "normal"
}
export type OrbitProps = Omit<OrbitOptions, "items"> & {
  style?: CSSProperties
  rings: OrbitRing[]
  center: () => ReactNode
  label: string
  showControls?: boolean
}
const { Root, Playback } = createParts(orbitPrimitive, { root: "div", playback: "button" })
export function Orbit(props: OrbitProps) {
  const stage = Math.max(224, ...props.rings.map((ring, index) => orbitRadius(ring.radius, index) * 2 + 64))
  return (
    <Root
      style={props.style}
      paused={props.paused}
      defaultPaused={props.defaultPaused}
      onPausedChange={props.onPausedChange}
      items={props.rings.flatMap((ring) => ring.items.map(({ id, label }) => ({ id, label })))}
      aria-label={props.label}
    >
      {(state) => (
        <>
          <div data-sd-orbit-stage="" style={{ "--_stage": stage + "px" } as CSSProperties}>
            <div data-sd-orbit-center="">{props.center()}</div>
            {props.rings.map((ring, i) => (
              <ul
                key={i}
                role="list"
                data-sd-orbit-ring=""
                data-outer={i === props.rings.length - 1 ? "" : undefined}
                data-reverse={ring.direction === "reverse" ? "" : undefined}
                style={
                  {
                    "--_diameter": (orbitRadius(ring.radius, i) * 200) / stage + "%",
                    "--_cycle": `calc(var(--sd-duration-pulse) * var(--sd-orbit-speed) * ${(ring.speed === "slow" ? 24 : 14) + i * 10})`,
                    "--_phase": `calc(var(--_cycle) * ${-i * 0.13})`,
                  } as CSSProperties
                }
              >
                {ring.items.map((item, j) => {
                  const Tag = item.href ? "a" : item.onSelect ? "button" : "span"
                  return (
                    <li
                      key={item.id}
                      aria-label={item.label}
                      data-sd-orbit-item=""
                      style={{ "--_angle": (j * 360) / ring.items.length + "deg" } as CSSProperties}
                    >
                      <Tag
                        data-sd-orbit-icon=""
                        data-orbit-id={item.id}
                        aria-label={item.label}
                        href={item.href}
                        type={item.onSelect ? "button" : undefined}
                        onClick={item.onSelect}
                        tabIndex={item.href || item.onSelect ? undefined : 0}
                      >
                        <span aria-hidden="true" data-sd-orbit-visual="">
                          {item.icon()}
                        </span>
                        <span data-sd-orbit-caption="" aria-hidden="true">
                          {item.label}
                        </span>
                      </Tag>
                    </li>
                  )
                })}
              </ul>
            ))}
          </div>
          {props.showControls !== false && (
            <Playback {...buttonAttrs("outline", "sm")}>{state.paused ? "Play orbit" : "Pause orbit"}</Playback>
          )}
        </>
      )}
    </Root>
  )
}
