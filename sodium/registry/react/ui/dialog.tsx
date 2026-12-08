"use client"
import type { ComponentProps } from "react"
import {
  Dialog,
  DialogBackdrop,
  DialogClose as DialogClosePrimitive,
  DialogContent as DialogContentPrimitive,
  DialogDescription,
  DialogTitle,
  DialogTrigger as DialogTriggerPrimitive,
} from "@ui-sdk/react/dialog"
import { buttonAttrs, type ButtonSize, type ButtonVariant } from "./button"
import "./dialog.css"

type Look = { variant?: ButtonVariant; size?: ButtonSize }

/** Opens the dialog. Looks like an outline Button unless you pass `variant`. */
function DialogTrigger({ variant = "outline", size, ...props }: ComponentProps<typeof DialogTriggerPrimitive> & Look) {
  return <DialogTriggerPrimitive {...buttonAttrs(variant, size)} {...props} />
}

/** Closes the dialog. Its `value` is reported as `returnValue` in `onOpenChange`. */
function DialogClose({ variant = "outline", size, ...props }: ComponentProps<typeof DialogClosePrimitive> & Look) {
  return <DialogClosePrimitive {...buttonAttrs(variant, size)} {...props} />
}

type DialogContentProps = ComponentProps<typeof DialogContentPrimitive> & {
  /** Show the × button in the corner. Defaults to `true`. */
  showClose?: boolean
}

/** The dialog panel, with its backdrop. Put a `DialogTitle` inside so it has a name. */
function DialogContent({ showClose = true, children, ...props }: DialogContentProps) {
  return (
    <>
      <DialogBackdrop />
      <DialogContentPrimitive {...props}>
        {(state) => (
          <>
            {typeof children === "function" ? children(state) : children}
            {showClose && (
              <DialogClosePrimitive data-sd-dialog-x="" aria-label="Close">
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="m4.5 4.5 7 7m0-7-7 7" />
                </svg>
              </DialogClosePrimitive>
            )}
          </>
        )}
      </DialogContentPrimitive>
    </>
  )
}

/** Groups the title and description. */
function DialogHeader(props: ComponentProps<"div">) {
  return <div data-sd-dialog-header="" {...props} />
}

/** Holds the dialog's actions, aligned to the end. */
function DialogFooter(props: ComponentProps<"div">) {
  return <div data-sd-dialog-footer="" {...props} />
}

export { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger }
export type { DialogContentProps }
