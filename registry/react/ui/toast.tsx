"use client"
import type { ComponentProps } from "react"
import { ToastRegion, toast, createToaster } from "@ui-sdk/react/toast"
import "./toast.css"

/**
 * Where toasts appear. Render it once near your app's root, then call
 * `toast("Saved", { description, type, action })` from anywhere.
 */
function Toaster(props: ComponentProps<typeof ToastRegion>) {
  return <ToastRegion side="bottom" align="end" {...props} />
}

export { createToaster, toast, Toaster }
