import { omit, Show } from "solid-js"
import type { JSX } from "@solidjs/web"
import {
  Dialog,
  DialogBackdrop,
  DialogClose as DialogClosePrimitive,
  DialogContent as DialogContentPrimitive,
  DialogDescription,
  DialogTitle,
  DialogTrigger as DialogTriggerPrimitive,
} from "@ui-sdk/solid/dialog"
import { buttonAttrs, type ButtonSize, type ButtonVariant } from "./button"
import "./dialog.css"

type Look = { variant?: ButtonVariant; size?: ButtonSize }

/** Opens the dialog. Looks like an outline Button unless you pass `variant`. */
function DialogTrigger(props: Parameters<typeof DialogTriggerPrimitive>[0] & Look) {
  const rest = omit(props, "variant", "size")
  return <DialogTriggerPrimitive {...buttonAttrs(props.variant ?? "outline", props.size)} {...rest} />
}

/** Closes the dialog. Its `value` is reported as `returnValue` in `onOpenChange`. */
function DialogClose(props: Parameters<typeof DialogClosePrimitive>[0] & Look) {
  const rest = omit(props, "variant", "size")
  return <DialogClosePrimitive {...buttonAttrs(props.variant ?? "outline", props.size)} {...rest} />
}

type DialogContentProps = Parameters<typeof DialogContentPrimitive>[0] & {
  /** Show the × button in the corner. Defaults to `true`. */
  showClose?: boolean
}

/** The dialog panel, with its backdrop. Put a `DialogTitle` inside so it has a name. */
function DialogContent(props: DialogContentProps) {
  const rest = omit(props, "showClose", "children")
  return (
    <>
      <DialogBackdrop />
      <DialogContentPrimitive {...rest}>
        {props.children}
        <Show when={props.showClose ?? true}>
          <DialogClosePrimitive data-sd-dialog-x aria-label="Close">
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="m4.5 4.5 7 7m0-7-7 7" />
            </svg>
          </DialogClosePrimitive>
        </Show>
      </DialogContentPrimitive>
    </>
  )
}

/** Groups the title and description. */
function DialogHeader(props: JSX.HTMLAttributes<HTMLDivElement>) {
  return <div data-sd-dialog-header {...props} />
}

/** Holds the dialog's actions, aligned to the end. */
function DialogFooter(props: JSX.HTMLAttributes<HTMLDivElement>) {
  return <div data-sd-dialog-footer {...props} />
}

export { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger }
export type { DialogContentProps }
