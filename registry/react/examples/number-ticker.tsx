"use client"
import { NumberTicker } from "@/components/ui/number-ticker"

export function Example() {
  return <NumberTicker label="Total balance" defaultValue={1248.50} prefix="$" fractionDigits={2} step={137.25} presets={[1248.50, 2539.75, 406.25]} />
}
