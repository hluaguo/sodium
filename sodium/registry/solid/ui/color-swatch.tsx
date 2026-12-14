import { createMemo } from "solid-js"
import { createParts } from "@ui-sdk/solid/primitive"
import { createCopyControl } from "@/lib/sodium-copy-button"
import { swatchDetails, type ColorSwatchProps } from "@/lib/sodium-color-swatch"
import "./color-swatch.css"

export type { ColorSwatchProps }
const { Root } = createParts(createCopyControl("color-swatch"), { root: "button" })

export function ColorSwatch(props: ColorSwatchProps) {
  const data = createMemo(() => swatchDetails(props))
  return (
    <Root
      text={data().text}
      disabled={data().disabled}
      onCopy={props.onCopy}
      aria-label={`Copy ${props.label}`}
      aria-description={data().description}
    >
      {(state) => (
        <>
          <span data-sd-swatch-chip="" style={{ "background-color": data().hex, color: data().ink }}>
            {data().ratio && <span data-sd-swatch-contrast="">{data().ratio}</span>}
          </span>
          <span data-sd-swatch-info="">
            <span data-sd-swatch-top="">
              <strong>{props.label}</strong>
              <span data-sd-swatch-status="" aria-live="polite">
                {data().disabled
                  ? null
                  : state.value === "copied"
                    ? "Copied"
                    : state.value === "error"
                      ? "Try again"
                      : "Copy"}
              </span>
            </span>
            <span data-sd-swatch-value="" title={data().text}>
              {data().text}
            </span>
            {!data().hex ? <small>Invalid hex color</small> : props.description && <small>{props.description}</small>}
          </span>
        </>
      )}
    </Root>
  )
}
