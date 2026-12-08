import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputScrubArea,
} from "@/components/ui/number-input"

function Example(props: { step?: number; disabled?: boolean; currency?: boolean } = {}) {
  return (
    <div style={{ width: "min(100%, 16rem)" }}>
      <NumberInput
        defaultValue={24}
        min={0}
        max={100}
        step={props.step ?? 1}
        disabled={props.disabled}
        format={props.currency ? { style: "currency", currency: "USD" } : { maximumFractionDigits: 0 }}
      >
        <NumberInputScrubArea>Budget</NumberInputScrubArea>
        <NumberInputGroup>
          <NumberInputDecrement aria-label="Decrease budget">−</NumberInputDecrement>
          <NumberInputControl aria-label="Budget" />
          <NumberInputIncrement aria-label="Increase budget">+</NumberInputIncrement>
        </NumberInputGroup>
      </NumberInput>
    </div>
  )
}

export { Example }
