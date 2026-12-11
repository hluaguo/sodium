"use client"
import type { ComponentProps } from "react"
import { ToastRegion, toast, createToaster } from "@ui-sdk/react/toast"
import "./toast.css"

function Toaster(props: ComponentProps<typeof ToastRegion>) {
  return <ToastRegion side="bottom" align="end" {...props} />
}

export { createToaster, toast, Toaster }
