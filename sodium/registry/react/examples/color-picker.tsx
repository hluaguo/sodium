import { ColorPicker } from "@/components/ui/color-picker"

const presets = ["#181818", "#6a6a6a", "#d4d4d4", "#dc2626", "#ea580c", "#16a34a", "#2563eb", "#7c3aed"]

function Example(props: { alpha?: boolean; presets?: boolean; disabled?: boolean } = {}) {
  return (
    <ColorPicker
      label="Label color"
      defaultValue="#2563eb"
      alpha={props.alpha}
      presets={props.presets === false ? undefined : presets}
      disabled={props.disabled}
    />
  )
}

export { Example }
