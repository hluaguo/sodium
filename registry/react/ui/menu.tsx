"use client"
import type { ComponentProps } from "react"
import {
  Menu,
  MenuCheckboxItem as MenuCheckboxItemPrimitive,
  MenuContent as MenuContentPrimitive,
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
} from "@ui-sdk/react/menu"
import { buttonAttrs, type ButtonSize, type ButtonVariant } from "./button"
import "./menu.css"

type Look = { variant?: ButtonVariant; size?: ButtonSize }

/** Opens the menu. Looks like an outline Button unless you pass `variant`. */
function MenuTrigger({ variant = "outline", size, ...props }: ComponentProps<typeof MenuTriggerPrimitive> & Look) {
  return <MenuTriggerPrimitive {...buttonAttrs(variant, size)} {...props} />
}

/** The list of commands. Handle choices with `onAction` on `Menu`, or `onSelect` per item. */
function MenuContent(props: ComponentProps<typeof MenuContentPrimitive>) {
  return <MenuContentPrimitive sideOffset={8} {...props} />
}

/** Nested submenu panel with 4px offset and ui-sdk safe-triangle traversal. */
function MenuSubContent(props: ComponentProps<typeof MenuSubContentPrimitive>) {
  return <MenuSubContentPrimitive sideOffset={4} {...props} />
}

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
)

/** An item that toggles a setting, with a check mark. */
function MenuCheckboxItem({ children, ...props }: ComponentProps<typeof MenuCheckboxItemPrimitive>) {
  return (
    <MenuCheckboxItemPrimitive {...props}>
      {(state) => (
        <>
          <MenuItemIndicator>
            <Check />
          </MenuItemIndicator>
          {typeof children === "function" ? children(state) : children}
        </>
      )}
    </MenuCheckboxItemPrimitive>
  )
}

/** One choice in a `MenuRadioGroup`, with a dot. */
function MenuRadioItem({ children, ...props }: ComponentProps<typeof MenuRadioItemPrimitive>) {
  return (
    <MenuRadioItemPrimitive {...props}>
      {(state) => (
        <>
          <MenuItemIndicator>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="3" fill="currentColor" />
            </svg>
          </MenuItemIndicator>
          {typeof children === "function" ? children(state) : children}
        </>
      )}
    </MenuRadioItemPrimitive>
  )
}

export {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent as MenuSubContentPrimitive,
  MenuSubTrigger,
  MenuTrigger,
}
