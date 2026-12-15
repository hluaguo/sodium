import { For } from "solid-js"
import { Slider } from "@/components/ui/slider"
import { tokensFor, tokenValue } from "./foundations"
import { useSegmentedIndicator } from "./motion"
import { themeControls, themePresets, type ThemeSettings } from "./theme-settings"
import "./theme-controls.css"

export function Mode(props: { dark: boolean; change: (dark: boolean) => void }) {
  return (
    <div class="segmented" role="group" aria-label="Preview theme">
      <button type="button" aria-pressed={!props.dark ? "true" : "false"} onClick={() => props.change(false)}>
        Light
      </button>
      <button type="button" aria-pressed={props.dark ? "true" : "false"} onClick={() => props.change(true)}>
        Dark
      </button>
    </div>
  )
}

const palettes = [false, true].map((dark) =>
  Object.fromEntries(tokensFor("Color").map((token) => [token.cssVar, tokenValue(token, dark)])),
)

export function previewPalette(dark: boolean) {
  return palettes[dark ? 1 : 0]!
}

export function ThemePresets(props: { settings: ThemeSettings; onChange: (settings: ThemeSettings) => void }) {
  let group: HTMLDivElement | undefined
  let indicator: HTMLSpanElement | undefined
  useSegmentedIndicator(
    () => group,
    () => indicator,
    () => props.settings.preset,
  )
  return (
    <div class="theme-presets" role="group" aria-label="Theme presets" ref={group}>
      <span class="nav-indicator" aria-hidden="true" ref={indicator} />
      <For each={themePresets}>
        {(preset, index) => (
          <button
            type="button"
            aria-pressed={preset.settings.preset === props.settings.preset ? "true" : "false"}
            onClick={() => props.onChange(preset.settings)}
            onKeyDown={(event) => {
              const count = themePresets.length
              let next = index()
              if (event.key === "ArrowRight") next = (next + 1) % count
              else if (event.key === "ArrowLeft") next = (next + count - 1) % count
              else if (event.key === "Home") next = 0
              else if (event.key === "End") next = count - 1
              else return
              event.preventDefault()
              group?.querySelectorAll("button")[next]?.focus()
              props.onChange(themePresets[next]!.settings)
            }}
          >
            {preset.name}
          </button>
        )}
      </For>
    </div>
  )
}

export function ThemeKnobs(props: {
  settings: ThemeSettings
  onChange: (settings: ThemeSettings) => void
  onCommit?: (settings: ThemeSettings) => void
  onPreview: (dark: boolean) => void
}) {
  return (
    <div class="theme-knobs">
      <For each={themeControls}>
        {(control) => (
          <Slider
            label={control.label}
            showValue
            data-unit={control.unit}
            format={control.unit === "%" ? { style: "unit", unit: "percent", maximumFractionDigits: 1 } : undefined}
            min={control.min}
            max={control.max}
            step={control.step}
            value={props.settings[control.key]}
            onValueCommit={(value) => {
              if (typeof value === "number") props.onCommit?.({ ...props.settings, [control.key]: value })
            }}
            onValueChange={(value) => {
              if (typeof value !== "number") return
              if (control.key === "light" || control.key === "dark") props.onPreview(control.key === "dark")
              props.onChange({ ...props.settings, [control.key]: value })
            }}
          />
        )}
      </For>
    </div>
  )
}
