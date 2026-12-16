import { onSettled } from "solid-js"
import { createToaster, Toaster } from "@/components/ui/toast"

export const siteToaster = createToaster({ duration: 5000 })

export default function ToasterHost() {
  onSettled(() => () => {
    siteToaster.dismiss()
  })
  return (
    <Toaster toaster={siteToaster} side="top" aria-label="Site notifications" data-agent-hidden class="site-toaster" />
  )
}
