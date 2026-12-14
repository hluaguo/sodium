import type { ChangeDetails } from "@ui-sdk/core"
import type { ComboboxValueChangeReason } from "@ui-sdk/core/combobox"
import { readClock } from "./sodium-clock"

export type TimeZoneOption = string | { value: string; label: string; keywords?: readonly string[] }
export type TimeZonePickerProps = {
  zones: readonly TimeZoneOption[]
  at?: number
  value?: string | null
  defaultValue?: string
  name?: string
  label?: string
  placeholder?: string
  selectOnFocus?: boolean
  disabled?: boolean
  hour12?: boolean
  locale?: string
  onValueChange?: (value: string | null, details: ChangeDetails<ComboboxValueChangeReason>) => void
}

export function timeZoneItems({ zones, at, hour12, locale }: TimeZonePickerProps) {
  const instant = new Date(at ?? Date.now())
  const seen = new Set<string>()
  return zones.flatMap((zone) => {
    const value = typeof zone === "string" ? zone : zone.value
    if (!value || seen.has(value)) return []
    seen.add(value)
    const city = value.split("/").at(-1)!.replaceAll("_", " ")
    const label = typeof zone === "string" ? city : zone.label
    const keywords = typeof zone === "string" ? [] : (zone.keywords ?? [])
    const { datetime, time } = readClock({ timeZone: value, hour12, locale }, instant)
    const offset = "UTC" + datetime.slice(-6)
    return [
      {
        value,
        label,
        keywords: [value, city, offset, offset.replace(/([+-])0/, "$1"), ...keywords],
        offset,
        datetime,
        time: at == null ? undefined : time,
      },
    ]
  })
}
