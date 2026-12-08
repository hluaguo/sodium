"use client"
import { createParts } from "@ui-sdk/react/primitive"
import type { CSSProperties } from "react"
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
  const text = formatNumber(props.value, props.fractionDigits, props.locale)
  return (
    <Root role="group" value={props.value} aria-label={props.label ?? "Value"}>
      <span data-sd-number-readable="">
        {props.prefix}
        {text}
        {props.suffix}
      </span>
      <span data-sd-number-display="" aria-hidden="true">
        {props.prefix}
        {Array.from(text).map((char, index) =>
          /^[0-9]$/.test(char) ? (
            <span key={index} data-sd-digit="">
              <span data-sd-digit-track="" style={{ "--sd-digit": char } as CSSProperties}>
                {digits.map((digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={index}>{char}</span>
          ),
        )}
        {props.suffix}
      </span>
    </Root>
  )
}
