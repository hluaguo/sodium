import { createSignal } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Navbar, type NavbarItem } from "@/components/ui/navbar"

const avatar = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a2a2a"/><circle cx="32" cy="26" r="11" fill="#d9d9d9"/><path d="M12 60c2-12 10-18 20-18s18 6 20 18" fill="#d9d9d9"/></svg>`,
)}`
const items: NavbarItem[] = [
  { id: "work", label: "Work", href: "#work" },
  { id: "writing", label: "Writing", href: "#writing" },
  { id: "about", label: "About", href: "#about" },
]
const FRAME: JSX.CSSProperties = {
  width: "min(100%, 56rem)",
  "border-radius": "var(--sd-radius-lg)",
  background: "var(--sd-bg)",
  overflow: "clip",
}

export function Example() {
  const [current, setCurrent] = createSignal("work")
  return (
    <div style={FRAME}>
      <Navbar
        name="Mira Okafor"
        href="#top"
        avatar={{ src: avatar, alt: "" }}
        items={items}
        current={current()}
        onNavigate={setCurrent}
        status={{ label: "Available for work", status: "success" }}
        time={{ timeZone: "Europe/Lisbon", city: "Lisbon" }}
        theme={{ storageKey: "sodium-theme" }}
        label="Personal site"
      />
    </div>
  )
}
