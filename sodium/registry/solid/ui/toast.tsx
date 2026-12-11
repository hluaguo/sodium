import { ToastRegion, toast, createToaster } from "@ui-sdk/solid/toast"
import "./toast.css"

function Toaster(props: Parameters<typeof ToastRegion>[0]) {
  return <ToastRegion side="bottom" align="end" {...props} />
}

export { createToaster, toast, Toaster }
