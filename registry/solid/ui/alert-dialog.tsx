import { omit } from "solid-js"
import type { JSX } from "@solidjs/web"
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
} from "@ui-sdk/solid/alert-dialog"
import { buttonAttrs, type ButtonSize, type ButtonVariant } from "./button"
import "./alert-dialog.css"

type Look = { variant?: ButtonVariant; size?: ButtonSize }

function AlertDialogTrigger(props: Parameters<typeof AlertDialogTriggerPrimitive>[0] & Look) {
  const rest = omit(props, "variant", "size")
  return <AlertDialogTriggerPrimitive {...buttonAttrs(props.variant ?? "outline", props.size)} {...rest} />
}

/** Closes the dialog. `value="confirm"` makes `confirm()` resolve true. */
function AlertDialogClose(props: Parameters<typeof AlertDialogClosePrimitive>[0] & Look) {
  const rest = omit(props, "variant", "size")
  return <AlertDialogClosePrimitive {...buttonAttrs(props.variant ?? "outline", props.size)} {...rest} />
}

/** The panel and its backdrop. Escape and outside presses don't close it: a person has to choose. */
function AlertDialogContent(props: Parameters<typeof AlertDialogContentPrimitive>[0]) {
  return (
    <>
      <AlertDialogBackdrop />
      <AlertDialogContentPrimitive {...props} />
    </>
  )
}

function AlertDialogHeader(props: JSX.HTMLAttributes<HTMLDivElement>) {
  return <div data-sd-dialog-header {...props} />
}

function AlertDialogFooter(props: JSX.HTMLAttributes<HTMLDivElement>) {
  return <div data-sd-dialog-footer {...props} />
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
