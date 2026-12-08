import { createEffect, createSignal, omit, Show } from "solid-js"
import {
  Combobox,
  ComboboxContent as ComboboxContentPrimitive,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput as ComboboxInputPrimitive,
  ComboboxItem as ComboboxItemPrimitive,
  ComboboxItemIndicator,
  ComboboxLabel,
  ComboboxList,
  ComboboxSeparator,
  ComboboxTrigger,
} from "@ui-sdk/solid/combobox"
import { observeFilterFlip, observeHighlight } from "@/lib/sodium-flip"
import "./combobox.css"

/** The text field, with a chevron button that opens the full list. */
function ComboboxInput(props: Parameters<typeof ComboboxInputPrimitive>[0]) {
  return (
    <div data-sd-combobox-field>
      <ComboboxInputPrimitive {...props} />
      <ComboboxTrigger aria-label="Show options">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m5 6.5 3 3 3-3" />
        </svg>
      </ComboboxTrigger>
    </div>
  )
}

type ComboboxContentProps = Parameters<typeof ComboboxContentPrimitive>[0] & {
  /** Shown when nothing matches the text. Defaults to "No results." */
  empty?: string
}

/** The floating list. Children go inside a `ComboboxList`, built in. */
function ComboboxContent(props: ComboboxContentProps) {
  const rest = omit(props, "empty", "children")
  const [listEl, setListEl] = createSignal<HTMLDivElement | undefined>()
  createEffect(
    () => listEl(),
    (node) => {
      if (!node) return
      const stopHighlight = observeHighlight(node, '[data-slot="combobox-item"]')
      const stopFlip = observeFilterFlip(node, '[data-slot="combobox-item"]')
      return () => {
        stopHighlight()
        stopFlip()
      }
    },
  )
  return (
    <ComboboxContentPrimitive sideOffset={8} {...rest}>
      <Show when={props.empty !== ""}>
        <ComboboxEmpty>{props.empty ?? "No results."}</ComboboxEmpty>
      </Show>
      <ComboboxList ref={(node) => setListEl(node)}>{props.children}</ComboboxList>
    </ComboboxContentPrimitive>
  )
}

/** One choice, with a check mark while selected. */
function ComboboxItem(props: Parameters<typeof ComboboxItemPrimitive>[0]) {
  const rest = omit(props, "children")
  return (
    <ComboboxItemPrimitive {...rest}>
      {props.children}
      <ComboboxItemIndicator aria-hidden="true">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
      </ComboboxItemIndicator>
    </ComboboxItemPrimitive>
  )
}

export {
  Combobox,
  ComboboxContent,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxSeparator,
}
export type { ComboboxContentProps }
