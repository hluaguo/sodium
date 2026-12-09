import type { JSX } from "@solidjs/web"
import { Dynamic } from "@solidjs/web"
import { For } from "solid-js"
import { createParts } from "@ui-sdk/solid/primitive"
import { orbitPrimitive, orbitRadius, type OrbitOptions } from "@/lib/sodium-orbit"
import { buttonAttrs } from "./button"
import "./orbit.css"

export type OrbitItem = { id: string; label: string; icon: () => JSX.Element; href?: string; onSelect?: () => void }
export type OrbitRing = {
  /** Full-size radius in pixels. Allow room for the centre's half-diagonal plus an icon. */
  radius?: number
  items: OrbitItem[]
  direction?: "forward" | "reverse"
  speed?: "slow" | "normal"
}
export type OrbitProps = Omit<OrbitOptions, "items"> & {
  style?: JSX.CSSProperties
  rings: OrbitRing[]
  center: () => JSX.Element
  label: string
  showControls?: boolean
}
const { Root, Playback } = createParts(orbitPrimitive, { root: "div", playback: "button" })
export function Orbit(props: OrbitProps) {
  const stage = () => Math.max(224, ...props.rings.map((ring, index) => orbitRadius(ring.radius, index) * 2 + 64))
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
          <div data-sd-orbit-stage="" style={{ "--_stage": stage() + "px" }}>
            <div data-sd-orbit-center="">{props.center()}</div>
            <For each={props.rings}>
              {(ring, i) => (
                <ul
                  role="list"
                  data-sd-orbit-ring=""
                  data-outer={i() === props.rings.length - 1 ? "" : undefined}
                  data-reverse={ring.direction === "reverse" ? "" : undefined}
                  style={{
                    "--_diameter": (orbitRadius(ring.radius, i()) * 200) / stage() + "%",
                    "--_cycle": `calc(var(--sd-duration-pulse) * var(--sd-orbit-speed) * ${(ring.speed === "slow" ? 24 : 14) + i() * 10})`,
                    "--_phase": `calc(var(--_cycle) * ${-i() * 0.13})`,
                  }}
                >
                  <For each={ring.items}>
                    {(item, j) => (
                      <li
                        aria-label={item.label}
                        data-sd-orbit-item=""
                        style={{ "--_angle": (j() * 360) / ring.items.length + "deg" }}
                      >
                        <Dynamic
                          component={item.href ? "a" : item.onSelect ? "button" : "span"}
                          data-sd-orbit-icon=""
                          data-orbit-id={item.id}
                          aria-label={item.label}
                          href={item.href}
                          type={item.onSelect ? "button" : undefined}
                          onClick={item.onSelect}
                          tabindex={item.href || item.onSelect ? undefined : 0}
                        >
                          <span aria-hidden="true" data-sd-orbit-visual="">
                            {item.icon()}
                          </span>
                          <span data-sd-orbit-caption="" aria-hidden="true">
                            {item.label}
                          </span>
                        </Dynamic>
                      </li>
                    )}
                  </For>
                </ul>
              )}
            </For>
          </div>
          {props.showControls !== false && (
            <Playback {...buttonAttrs("outline", "sm")}>{state.paused ? "Play orbit" : "Pause orbit"}</Playback>
          )}
        </>
      )}
    </Root>
  )
}
