"use client"
import type { ComponentProps } from "react"
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose as AlertDialogClosePrimitive,
  AlertDialogContent as AlertDialogContentPrimitive,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger as AlertDialogTriggerPrimitive,
  confirm,
  createConfirm,
} from "@ui-sdk/react/alert-dialog"
import { buttonAttrs, type ButtonSize, type ButtonVariant } from "./button"
import "./alert-dialog.css"

type Look = { variant?: ButtonVariant; size?: ButtonSize }

function AlertDialogTrigger({
  variant = "outline",
  size,
  ...props
}: ComponentProps<typeof AlertDialogTriggerPrimitive> & Look) {
  return <AlertDialogTriggerPrimitive {...buttonAttrs(variant, size)} {...props} />
}

/** Closes the dialog. `value="confirm"` makes `confirm()` resolve true. */
function AlertDialogClose({
  variant = "outline",
  size,
  ...props
}: ComponentProps<typeof AlertDialogClosePrimitive> & Look) {
  return <AlertDialogClosePrimitive {...buttonAttrs(variant, size)} {...props} />
}

/** The panel and its backdrop. Escape and outside presses don't close it: a person has to choose. */
function AlertDialogContent(props: ComponentProps<typeof AlertDialogContentPrimitive>) {
  return (
    <>
      <AlertDialogBackdrop />
      <AlertDialogContentPrimitive {...props} />
    </>
  )
}

function AlertDialogHeader(props: ComponentProps<"div">) {
  return <div data-sd-dialog-header="" {...props} />
}

function AlertDialogFooter(props: ComponentProps<"div">) {
  return <div data-sd-dialog-footer="" {...props} />
}

export {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  confirm,
  createConfirm,
}
