"use client"
import type { ChangeDetails } from "@ui-sdk/core"
import type { SelectValueChangeReason } from "@ui-sdk/core/select"
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "./select"
import "./model-selector.css"

export type ModelOption = { value: string; label: string; description: string; mark?: string; disabled?: boolean }
export type ModelSelectorProps = {
  models: ModelOption[]
  value?: string | null
  defaultValue?: string
  label?: string
  disabled?: boolean
  onValueChange?: (value: string | null, details: ChangeDetails<SelectValueChangeReason>) => void
}

export function ModelSelector(props: ModelSelectorProps) {
  return (
    <div data-slot="model-selector">
      <Select
        items={props.models}
        value={props.value}
        defaultValue={props.defaultValue}
        disabled={props.disabled}
        onValueChange={(value, details) => props.onValueChange?.(typeof value === "string" ? value : null, details)}
      >
        <SelectTrigger aria-label={props.label ?? "Model"}>
          <SelectValue placeholder="Select a model">
            {(state) =>
              state.placeholder ? (
                "Select a model"
              ) : (
                <span data-sd-model-selected="">
                  <span data-sd-model-mark="" aria-hidden="true">
                    {props.models.find((model) => model.value === state.value)?.mark ?? state.label.slice(0, 1)}
                  </span>
                  <span>{state.label}</span>
                </span>
              )
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent data-sd-model-content="">
          {props.models.map((model) => (
            <SelectItem key={model.value} value={model.value} label={model.label} disabled={model.disabled}>
              <span data-sd-model-mark="" aria-hidden="true">
                {model.mark ?? model.label.slice(0, 1)}
              </span>
              <span data-sd-model-info="">
                <strong>{model.label}</strong>
                <span>{model.description}</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
