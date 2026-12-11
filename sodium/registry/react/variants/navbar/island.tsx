"use client"
import { useState, type CSSProperties } from "react"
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
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="8.25" />
    <path d="M3.75 12h16.5M12 3.75c-2.75 2.9-2.75 13.6 0 16.5" />
  </svg>
)

const SCROLL: CSSProperties = {
  width: "min(100%, 60rem)",
  height: "26rem",
  overflowY: "auto",
  border: "1px solid var(--sd-border)",
  borderRadius: "var(--sd-radius-lg)",
  background: "var(--sd-bg)",
}
const HERO: CSSProperties = { display: "grid", gap: "0.5rem", padding: "3rem 1.5rem 3.5rem", textAlign: "center" }
const TITLE: CSSProperties = { margin: "0", fontSize: "1.5rem", fontWeight: "600", letterSpacing: "-0.01em" }
const LEAD: CSSProperties = { margin: "0 auto", color: "var(--sd-muted-fg)" }
const BODY: CSSProperties = {
  display: "grid",
  gap: "2rem",
  maxWidth: "36rem",
  margin: "0 auto",
  padding: "0 1.5rem 4rem",
}
const SECTION: CSSProperties = { display: "grid", gap: "0.5rem" }
const HEADING: CSSProperties = { margin: "0", fontSize: "1rem", fontWeight: "600" }
const MUTED: CSSProperties = { margin: "0", color: "var(--sd-muted-fg)" }

export function Example() {
  const [current, setCurrent] = useState("pricing")
  return (
    <div style={SCROLL}>
      <Navbar
        name="Meridian"
        href="#top"
        logo={<Logo />}
        items={items}
        actions={actions}
        current={current}
        onNavigate={(id) => {
          if (pages.has(id)) setCurrent(id)
        }}
        motion="island"
        label="Site with island"
      />
      <div style={HERO}>
        <h2 style={TITLE}>Ship with fewer moving parts</h2>
        <p style={LEAD}>Meridian keeps deploys, metrics and automations in one calm place.</p>
      </div>
      <div style={BODY}>
        <section style={SECTION}>
          <h3 style={HEADING}>Platform</h3>
          <p style={MUTED}>
            One place to deploy, observe and roll back. Every change lands behind a preview you can share before it
            ships.
          </p>
        </section>
        <section style={SECTION}>
          <h3 style={HEADING}>Analytics</h3>
          <p style={MUTED}>
            Release health updates as traffic arrives, so a regression shows up in minutes rather than in next week's
            report.
          </p>
        </section>
        <section style={SECTION}>
          <h3 style={HEADING}>Automations</h3>
          <p style={MUTED}>
            Recurring chores run on a schedule you can read. Each run leaves a record of what it touched and why.
          </p>
        </section>
        <section style={SECTION}>
          <h3 style={HEADING}>Security</h3>
          <p style={MUTED}>
            Access follows roles, every action is audited, and keys rotate on their own before anyone has to remember.
          </p>
        </section>
      </div>
    </div>
  )
}
