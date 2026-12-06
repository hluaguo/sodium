import { ToastRegion, toast, createToaster } from "@ui-sdk/solid/toast"
import "./toast.css"

/**
 * Where toasts appear. Render it once near your app's root, then call
 * `toast("Saved", { description, type, action })` from anywhere.
 */
function Toaster(props: Parameters<typeof ToastRegion>[0]) {
  return <ToastRegion side="bottom" align="end" {...props} />
}

export { createToaster, toast, Toaster }
