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

function DialogTrigger({ variant = "outline", size, ...props }: ComponentProps<typeof DialogTriggerPrimitive> & Look) {
  return <DialogTriggerPrimitive {...buttonAttrs(variant, size)} {...props} />
}

function DialogClose({ variant = "outline", size, ...props }: ComponentProps<typeof DialogClosePrimitive> & Look) {
  return <DialogClosePrimitive {...buttonAttrs(variant, size)} {...props} />
}

type DialogContentProps = ComponentProps<typeof DialogContentPrimitive> & {
  showClose?: boolean
}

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

function DialogHeader(props: ComponentProps<"div">) {
  return <div data-sd-dialog-header="" {...props} />
}

function DialogFooter(props: ComponentProps<"div">) {
  return <div data-sd-dialog-footer="" {...props} />
}

export { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger }
export type { DialogContentProps }
