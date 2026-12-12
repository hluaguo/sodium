import { createEffect, createMemo, createSignal, For } from "solid-js"
import {
  COLOR_SCHEMES,
  createColorScheme,
  type ColorScheme,
  type ColorSchemeController,
  type ResolvedColorScheme,
} from "@/lib/sodium-color-scheme"
import { SegmentedControl, SegmentedControlItem } from "./segmented-control"
import "./theme-switch.css"

export type { ColorScheme, ResolvedColorScheme }
export type ThemeSwitchProps = {
  value?: ColorScheme
  defaultValue?: ColorScheme
  onValueChange?: (scheme: ColorScheme, resolved: ResolvedColorScheme) => void
  storageKey?: string | null
  system?: boolean
  size?: "sm" | "md" | "lg"
  label?: string
}

const names: Record<ColorScheme, string> = { light: "Light", system: "System", dark: "Dark" }
const paths: Record<ColorScheme, string> = {
  light:
    "M8 10.75a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5ZM8 1.75v1M8 13.25v1M3.58 3.58l.7.7M11.72 11.72l.7.7M1.75 8h1M13.25 8h1M3.58 12.42l.7-.7M11.72 4.28l.7-.7",
  system: "M2.75 3.25h10.5v7.5H2.75zM6 13.75h4M8 10.75v3",
  dark: "M13.25 9.4A5.25 5.25 0 1 1 6.6 2.75a4.25 4.25 0 0 0 6.65 6.65Z",
}

export function ThemeSwitch(props: ThemeSwitchProps) {
  const [scheme, setScheme] = createSignal<ColorScheme>(() => props.value ?? props.defaultValue ?? "system")
  const controlled = createMemo(() => props.value !== undefined)
  let controller: ColorSchemeController | undefined
  const options = () => COLOR_SCHEMES.filter((item) => item !== "system" || props.system !== false)
  createEffect(
    () => [props.storageKey, controlled()] as const,
    ([storageKey, isControlled]) => {
      let ready = false
      controller = createColorScheme({
        storageKey,
        value: props.value,
        defaultScheme: props.defaultValue,
        onChange: (next, resolved) => {
          setScheme(next)
          if (ready && !isControlled) props.onValueChange?.(next, resolved)
        },
      })
      if (!isControlled && props.system === false && controller.get() === "system")
        controller.set(controller.resolved())
      ready = true
      return () => controller?.destroy()
    },
  )
  createEffect(
    () => props.value,
    (value) => {
      if (value && controller && value !== controller.get()) controller.set(value)
    },
  )
  return (
    <SegmentedControl<ColorScheme>
      aria-label={props.label ?? "Theme"}
      size={props.size ?? "sm"}
      value={props.value ?? scheme()}
      onValueChange={(next) => {
        if (!next) return
        if (props.value !== undefined && controller) props.onValueChange?.(next, controller.resolved(next))
        else if (controller) controller.set(next)
        else setScheme(next)
      }}
      data-sd-theme-switch=""
    >
      <For each={options()}>
        {(item) => (
          <SegmentedControlItem value={item} aria-label={names[item]} title={names[item]}>
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d={paths[item]} />
            </svg>
          </SegmentedControlItem>
        )}
      </For>
    </SegmentedControl>
  )
}
