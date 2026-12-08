import { createMemo, For, Show } from "solid-js"
import { createParts } from "@ui-sdk/solid/primitive"
import { animatedNumberPrimitive, digits, formatNumber } from "@/lib/sodium-animated-number"
import "./animated-number.css"

const { Root } = createParts(animatedNumberPrimitive, { root: "span" })
export type AnimatedNumberProps = {
  value: number
  label?: string
  fractionDigits?: number
  locale?: string
  prefix?: string
  suffix?: string
}
export function AnimatedNumber(props: AnimatedNumberProps) {
  const text = createMemo(() => formatNumber(props.value, props.fractionDigits, props.locale))
  const characters = createMemo(() => Array.from(text()))
  return (
    <Root role="group" value={props.value} aria-label={props.label ?? "Value"}>
      <span data-sd-number-readable="">
        {props.prefix}
        {text()}
        {props.suffix}
      </span>
      <span data-sd-number-display="" aria-hidden="true">
        {props.prefix}
        <For each={Array.from({ length: characters().length }, (_, i) => i)}>
          {(index) => (
            <Show when={/^[0-9]$/.test(characters()[index] ?? "")} fallback={<span>{characters()[index]}</span>}>
              <span data-sd-digit="">
                <span data-sd-digit-track="" style={{ "--sd-digit": characters()[index] }}>
                  <For each={digits}>{(digit) => <span>{digit}</span>}</For>
                </span>
              </span>
            </Show>
          )}
        </For>
        {props.suffix}
      </span>
    </Root>
  )
}
