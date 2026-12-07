import { createMemo, createSignal, For, Show } from "solid-js"
import { createParts } from "@ui-sdk/solid/primitive"
import { Button } from "./button"
import { numberTickerPrimitive, tickerDigits, tickerSlots } from "@/lib/sodium-number-ticker"
import "./number-ticker.css"

const { Root } = createParts(numberTickerPrimitive, { root: "div" })
export type NumberTickerProps = {
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  fractionDigits?: number
  prefix?: string
  suffix?: string
  label?: string
  step?: number
  presets?: readonly number[]
}
export function NumberTicker(props: NumberTickerProps) {
  const [internal, setInternal] = createSignal(() => props.defaultValue ?? 0)
  const value = createMemo(() => props.value ?? internal())
  const formatted = createMemo(() => tickerSlots(value(), props.fractionDigits))
  const keys = createMemo(() => formatted().slots.map(slot => slot.key))
  const change = (next: number) => {
    if (props.value === undefined) setInternal(next)
    props.onValueChange?.(next)
  }
  return (
    <Root role="group" aria-label={props.label ?? "Number ticker"} value={value()} data-sodium-block="">
      <header data-sd-number-ticker-header="">
        <div data-sd-number-ticker-title="">
          <strong>{props.label ?? "Number ticker"}</strong>
          <span data-sd-number-ticker-index="" aria-hidden="true">{props.fractionDigits ?? 0} dp</span>
        </div>
        <div data-sd-number-ticker-actions="">
          <Button variant="outline" size="sm" aria-label="Decrease value" onClick={() => change(value() - (props.step ?? 1))}>−</Button>
          <Button variant="outline" size="sm" aria-label="Increase value" onClick={() => change(value() + (props.step ?? 1))}>+</Button>
        </div>
      </header>
      <div data-sd-number-ticker-stage="">
        <span data-sd-number-ticker-readable="" aria-live="polite" aria-atomic="true">{props.prefix}{formatted().text}{props.suffix}</span>
        <span data-sd-number-ticker-visual="" aria-hidden="true">
          {props.prefix}
          <For each={keys()}>{key => {
            const char = createMemo(() => formatted().slots.find(slot => slot.key === key)?.char ?? "")
            return <Show when={/^[0-9]$/.test(char())} fallback={<span>{char()}</span>}>
              <span data-sd-ticker-cell="">
                <span data-sd-ticker-track="" style={{ "--sd-digit": char() }}>
                  <For each={tickerDigits}>{digit => <span>{digit}</span>}</For>
                </span>
                <For each={[char()]}>{digit => <span data-sd-ticker-static="">{digit}</span>}</For>
              </span>
            </Show>
          }}</For>
          {props.suffix}
        </span>
      </div>
      <div data-sd-number-ticker-footer="">
        <span data-sd-number-ticker-step="">±{props.prefix}{tickerSlots(Math.abs(props.step ?? 1), props.fractionDigits).text}{props.suffix} / step</span>
        <Show when={props.presets?.length}>
          <div data-sd-number-ticker-presets="" role="group" aria-label="Preset values">
            <For each={props.presets}>{preset =>
              <Button variant={value() === preset ? "secondary" : "ghost"} size="sm" aria-pressed={value() === preset ? "true" : "false"} onClick={() => change(preset)}>{props.prefix}{tickerSlots(preset, props.fractionDigits).text}{props.suffix}</Button>
            }</For>
          </div>
        </Show>
      </div>
    </Root>
  )
}
