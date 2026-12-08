import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputScrubArea,
} from "@/components/ui/number-input"

function Example() {
  return (
    <div style={{ display: "grid", gap: "1rem", width: "min(100%, 16rem)" }}>
      <NumberInput defaultValue={49} min={0} step={1} format={{ style: "currency", currency: "USD" }}>
        <NumberInputScrubArea>Price</NumberInputScrubArea>
        <NumberInputGroup>
          <NumberInputDecrement aria-label="Decrease price">−</NumberInputDecrement>
          <NumberInputControl aria-label="Price" />
          <NumberInputIncrement aria-label="Increase price">+</NumberInputIncrement>
        </NumberInputGroup>
      </NumberInput>
      <NumberInput defaultValue={0.15} min={0} max={1} step={0.05} format={{ style: "percent" }}>
        <NumberInputScrubArea>Discount</NumberInputScrubArea>
        <NumberInputGroup>
          <NumberInputDecrement aria-label="Decrease discount">−</NumberInputDecrement>
          <NumberInputControl aria-label="Discount" />
          <NumberInputIncrement aria-label="Increase discount">+</NumberInputIncrement>
        </NumberInputGroup>
      </NumberInput>
    </div>
  )
}

export { Example }
