"use client"
import type { ComponentProps } from "react"
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose as DrawerClosePrimitive,
  DrawerContent as DrawerContentPrimitive,
  DrawerDescription,
  DrawerHandle,
  DrawerTitle,
  DrawerTrigger as DrawerTriggerPrimitive,
} from "@ui-sdk/react/drawer"
import { buttonAttrs, type ButtonSize, type ButtonVariant } from "./button"
import "./drawer.css"

type Look = { variant?: ButtonVariant; size?: ButtonSize }

function DrawerTrigger({ variant = "outline", size, ...props }: ComponentProps<typeof DrawerTriggerPrimitive> & Look) {
  return <DrawerTriggerPrimitive {...buttonAttrs(variant, size)} {...props} />
}

function DrawerClose({ variant = "outline", size, ...props }: ComponentProps<typeof DrawerClosePrimitive> & Look) {
  return <DrawerClosePrimitive {...buttonAttrs(variant, size)} {...props} />
}

type DrawerContentProps = ComponentProps<typeof DrawerContentPrimitive> & {
  /** The grab handle at the top of a bottom sheet. Defaults to `true`. */
  handle?: boolean
}

/**
 * A panel that slides in from an edge (`side` on `Drawer`, bottom by default).
 * Drag or swipe to dismiss; it moves itself, so its styles never touch translate.
 */
function DrawerContent({ handle = true, children, ...props }: DrawerContentProps) {
  return (
    <>
      <DrawerBackdrop />
      <DrawerContentPrimitive {...props}>
        {(state) => (
          <>
            {handle && <DrawerHandle aria-label="Resize" />}
            {typeof children === "function" ? children(state) : children}
          </>
        )}
      </DrawerContentPrimitive>
    </>
  )
}

function DrawerHeader(props: ComponentProps<"div">) {
  return <div data-sd-drawer-header="" {...props} />
}

function DrawerFooter(props: ComponentProps<"div">) {
  return <div data-sd-drawer-footer="" {...props} />
}

export { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger }
export type { DrawerContentProps }
