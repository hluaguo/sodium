import { createEffect, createSignal, omit } from "solid-js"
import {
  Menu,
  MenuCheckboxItem as MenuCheckboxItemPrimitive,
  MenuContent as MenuContentPrimitive,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem as MenuRadioItemPrimitive,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent as MenuSubContentPrimitive,
  MenuSubTrigger,
  MenuTrigger as MenuTriggerPrimitive,
} from "@ui-sdk/solid/menu"
import { observeHighlight } from "@/lib/sodium-flip"
import { buttonAttrs, type ButtonSize, type ButtonVariant } from "./button"
import "./menu.css"

const MENU_HIGHLIGHT_ITEMS =
  ':is([data-slot="menu-item"], [data-slot="menu-checkbox-item"], [data-slot="menu-radio-item"], [data-slot="menu-trigger"])'

type Look = { variant?: ButtonVariant; size?: ButtonSize }

function MenuTrigger(props: Parameters<typeof MenuTriggerPrimitive>[0] & Look) {
  const rest = omit(props, "variant", "size")
  return <MenuTriggerPrimitive {...buttonAttrs(props.variant ?? "outline", props.size)} {...rest} />
}

function MenuContent(props: Parameters<typeof MenuContentPrimitive>[0]) {
  const rest = omit(props, "ref")
  const [el, setEl] = createSignal<HTMLDivElement | undefined>()
  createEffect(
    () => el(),
    (node) => (node ? observeHighlight(node, MENU_HIGHLIGHT_ITEMS) : undefined),
  )
  return (
    <MenuContentPrimitive
      sideOffset={8}
      {...rest}
      ref={(node) => {
        setEl(node)
        if (typeof props.ref === "function") props.ref(node)
      }}
    />
  )
}

function MenuSubContent(props: Parameters<typeof MenuSubContentPrimitive>[0]) {
  const rest = omit(props, "ref")
  const [el, setEl] = createSignal<HTMLDivElement | undefined>()
  createEffect(
    () => el(),
    (node) => (node ? observeHighlight(node, MENU_HIGHLIGHT_ITEMS) : undefined),
  )
  return (
    <MenuSubContentPrimitive
      sideOffset={4}
      {...rest}
      ref={(node) => {
        setEl(node)
        if (typeof props.ref === "function") props.ref(node)
      }}
    />
  )
}

const Check = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
)

function MenuCheckboxItem(props: Parameters<typeof MenuCheckboxItemPrimitive>[0]) {
  const rest = omit(props, "children")
  return (
    <MenuCheckboxItemPrimitive {...rest}>
      <MenuItemIndicator>
        <Check />
      </MenuItemIndicator>
      {props.children}
    </MenuCheckboxItemPrimitive>
  )
}

function MenuRadioItem(props: Parameters<typeof MenuRadioItemPrimitive>[0]) {
  const rest = omit(props, "children")
  return (
    <MenuRadioItemPrimitive {...rest}>
      <MenuItemIndicator>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="3" fill="currentColor" />
        </svg>
      </MenuItemIndicator>
      {props.children}
    </MenuRadioItemPrimitive>
  )
}

export {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
}
