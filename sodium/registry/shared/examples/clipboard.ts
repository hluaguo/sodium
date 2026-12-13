import { copyText } from "@/lib/sodium-clipboard"

export async function copyLink(status: HTMLElement) {
  const copied = await copyText(location.href)
  status.textContent = copied ? "Link copied" : "Select the address and copy it manually."
}
