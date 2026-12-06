import { omit, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose as DrawerClosePrimitive,
  DrawerContent as DrawerContentPrimitive,
  DrawerDescription,
  DrawerHandle,
  DrawerTitle,
  DrawerTrigger as DrawerTriggerPrimitive,
} from "@ui-sdk/solid/drawer"
import { buttonAttrs, type ButtonSize, type ButtonVariant } from "./button"
import "./drawer.css"

type Look = { variant?: ButtonVariant; size?: ButtonSize }

function DrawerTrigger(props: Parameters<typeof DrawerTriggerPrimitive>[0] & Look) {
  const rest = omit(props, "variant", "size")
  return <DrawerTriggerPrimitive {...buttonAttrs(props.variant ?? "outline", props.size)} {...rest} />
}

function DrawerClose(props: Parameters<typeof DrawerClosePrimitive>[0] & Look) {
  const rest = omit(props, "variant", "size")
  return <DrawerClosePrimitive {...buttonAttrs(props.variant ?? "outline", props.size)} {...rest} />
}

type DrawerContentProps = Parameters<typeof DrawerContentPrimitive>[0] & {
  /** The grab handle at the top of a bottom sheet. Defaults to `true`. */
  handle?: boolean
}

/**
 * A panel that slides in from an edge (`side` on `Drawer`, bottom by default).
 * Drag or swipe to dismiss; it moves itself, so its styles never touch translate.
 */
function DrawerContent(props: DrawerContentProps) {
  const rest = omit(props, "handle", "children")
  return (
    <>
      <DrawerBackdrop />
      <DrawerContentPrimitive {...rest}>
        <Show when={props.handle ?? true}>
          <DrawerHandle aria-label="Resize" />
        </Show>
        {props.children}
      </DrawerContentPrimitive>
    </>
  )
}

function DrawerHeader(props: JSX.HTMLAttributes<HTMLDivElement>) {
  return <div data-sd-drawer-header {...props} />
}

function DrawerFooter(props: JSX.HTMLAttributes<HTMLDivElement>) {
  return <div data-sd-drawer-footer {...props} />
}

export { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger }
export type { DrawerContentProps }
