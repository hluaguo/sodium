"use client"
import { useEffect, useRef, useState } from "react"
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
  const [scheme, setScheme] = useState<ColorScheme>(props.value ?? props.defaultValue ?? "system")
  const controller = useRef<ColorSchemeController | null>(null)
  const latest = useRef(props)
  latest.current = props
  useEffect(() => {
    let ready = false
    const instance = createColorScheme({
      storageKey: latest.current.storageKey,
      value: latest.current.value,
      defaultScheme: latest.current.defaultValue,
      onChange: (next, resolved) => {
        setScheme(next)
        if (ready && latest.current.value === undefined) latest.current.onValueChange?.(next, resolved)
      },
    })
    controller.current = instance
    const { value, system } = latest.current
    if (!value && system === false && instance.get() === "system") instance.set(instance.resolved())
    ready = true
    return () => {
      instance.destroy()
      controller.current = null
    }
  }, [props.storageKey, props.value !== undefined])
  useEffect(() => {
    const instance = controller.current
    if (props.value && instance && props.value !== instance.get()) instance.set(props.value)
  }, [props.value])
  const options = COLOR_SCHEMES.filter((item) => item !== "system" || props.system !== false)
  return (
    <SegmentedControl<ColorScheme>
      aria-label={props.label ?? "Theme"}
      size={props.size ?? "sm"}
      value={props.value ?? scheme}
      onValueChange={(next) => {
        if (!next) return
        if (props.value !== undefined && controller.current)
          props.onValueChange?.(next, controller.current.resolved(next))
        else if (controller.current) controller.current.set(next)
        else setScheme(next)
      }}
      data-sd-theme-switch=""
    >
      {options.map((item) => (
        <SegmentedControlItem key={item} value={item} aria-label={names[item]} title={names[item]}>
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={paths[item]} />
          </svg>
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}
