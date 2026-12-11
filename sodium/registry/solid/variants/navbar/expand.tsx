import { createSignal } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Navbar, type NavbarAction, type NavbarItem } from "@/components/ui/navbar"

const items: NavbarItem[] = [
  {
    id: "product",
    label: "Product",
    links: [
      { id: "platform", label: "Platform", href: "#platform", description: "Deploy and scale from one place." },
      { id: "analytics", label: "Analytics", href: "#analytics", description: "Live metrics for every release." },
      {
        id: "automations",
        label: "Automations",
        href: "#automations",
        description: "Workflows that run on their own.",
      },
      { id: "security", label: "Security", href: "#security", description: "Access, audit and compliance." },
    ],
  },
  {
    id: "resources",
    label: "Resources",
    links: [
      { id: "docs", label: "Docs", href: "#docs", description: "Guides and API reference." },
      { id: "changelog", label: "Changelog", href: "#changelog", description: "What shipped this week." },
      { id: "community", label: "Community", href: "#community", description: "Ask and answer with others." },
    ],
  },
  { id: "pricing", label: "Pricing", href: "#pricing" },
  { id: "customers", label: "Customers", href: "#customers" },
]
const actions: NavbarAction[] = [
  { id: "sign-in", label: "Sign in", href: "#sign-in", variant: "ghost" },
  { id: "get-started", label: "Get started", href: "#get-started" },
]
const pages = new Set(items.flatMap((item) => ("links" in item ? item.links.map((link) => link.id) : [item.id])))

const Logo = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="8.25" />
    <path d="M3.75 12h16.5M12 3.75c-2.75 2.9-2.75 13.6 0 16.5" />
  </svg>
)

const TALL: JSX.CSSProperties = {
  width: "min(100%, 60rem)",
  "min-height": "24rem",
  border: "1px solid var(--sd-border)",
  "border-radius": "var(--sd-radius-lg)",
  background: "var(--sd-bg)",
  overflow: "clip",
}
const HERO: JSX.CSSProperties = {
  display: "grid",
  gap: "0.5rem",
  padding: "3rem 1.5rem 3.5rem",
  "text-align": "center",
}
const TITLE: JSX.CSSProperties = {
  margin: "0",
  "font-size": "1.5rem",
  "font-weight": "600",
  "letter-spacing": "-0.01em",
}
const LEAD: JSX.CSSProperties = { margin: "0 auto", color: "var(--sd-muted-fg)" }

export function Example() {
  const [current, setCurrent] = createSignal("pricing")
  return (
    <div style={TALL}>
      <Navbar
        name="Meridian"
        href="#top"
        logo={<Logo />}
        items={items}
        actions={actions}
        current={current()}
        onNavigate={(id) => {
          if (pages.has(id)) setCurrent(id)
        }}
        motion="expand"
        label="Site with panels"
      />
      <div style={HERO}>
        <h2 style={TITLE}>Ship with fewer moving parts</h2>
        <p style={LEAD}>Meridian keeps deploys, metrics and automations in one calm place.</p>
      </div>
    </div>
  )
}
