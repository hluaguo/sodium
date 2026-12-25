import { createSignal, For } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Navbar, type NavbarAction, type NavbarItem } from "@/components/ui/navbar"
import { Sparkline } from "@/components/ui/sparkline"

const icon = (path: string) => () => (
  <svg
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d={path} />
  </svg>
)

const CARD: JSX.CSSProperties = {
  display: "grid",
  width: "min(100%, 18rem)",
  "box-sizing": "border-box",
  margin: "0 auto",
  border: "1px solid var(--sd-border)",
  "border-radius": "var(--sd-radius)",
  background: "var(--sd-surface)",
  color: "var(--sd-fg)",
  "font-size": "var(--sd-text-sm)",
  "text-align": "start",
}
const ROW: JSX.CSSProperties = { display: "flex", "justify-content": "space-between", gap: "1rem", padding: "0.5rem 0" }
const QUIET: JSX.CSSProperties = { color: "var(--sd-muted-fg)" }

const rows = (list: [string, string][]) => () => (
  <div style={{ ...CARD, padding: "0.375rem 0.875rem" }}>
    <For each={list}>
      {([name, detail]) => (
        <div style={ROW}>
          <span>{name}</span>
          <span style={{ ...QUIET, "white-space": "nowrap" }}>{detail}</span>
        </div>
      )}
    </For>
  </div>
)
const steps = (list: string[]) => () => (
  <div style={{ ...CARD, padding: "0.875rem" }}>
    <For each={list}>
      {(name, index) => (
        <div>
          {index() > 0 && (
            <div
              style={{ width: "1px", height: "0.75rem", margin: "0 0.9375rem", background: "var(--sd-border-strong)" }}
            />
          )}
          <div
            style={{
              padding: "0.5rem 0.75rem",
              border: "1px solid var(--sd-border)",
              "border-radius": "var(--sd-radius-sm)",
            }}
          >
            {name}
          </div>
        </div>
      )}
    </For>
  </div>
)
const latency = () => (
  <div
    style={{
      ...CARD,
      padding: "0.875rem",
      gap: "0.25rem",
      "--sd-sparkline-width": "100%",
      "--sd-sparkline-height": "4rem",
    }}
  >
    <span style={QUIET}>Response time</span>
    <strong style={{ "font-size": "1.25rem", "font-weight": "600" }}>182 ms</strong>
    <Sparkline values={[241, 236, 248, 229, 214, 219, 203, 198, 204, 191, 187, 182]} area showEnd />
  </div>
)
const commands = () => (
  <pre style={{ ...CARD, padding: "0.875rem", overflow: "clip" }}>
    <code style={{ "font-family": "var(--sd-font-mono)", "font-size": "var(--sd-text-xs)", "line-height": "1.75" }}>
      <span style={QUIET}>$ meridian login{"\n"}</span>
      <span style={QUIET}>$ meridian link web{"\n"}</span>
      {"$ meridian deploy\n"}
      <span style={QUIET}>Live at web.meridian.dev</span>
    </code>
  </pre>
)

const items: NavbarItem[] = [
  {
    id: "product",
    label: "Product",
    links: [
      {
        id: "platform",
        label: "Platform",
        href: "#platform",
        description: "Deploy and scale from one place.",
        icon: icon("M10 2.75 17 6.5l-7 3.75L3 6.5zM3 10l7 3.75L17 10M3 13.5l7 3.75 7-3.75"),
        preview: rows([
          ["web", "Live"],
          ["api", "Live"],
          ["worker", "Building"],
        ]),
      },
      {
        id: "analytics",
        label: "Analytics",
        href: "#analytics",
        description: "Live metrics for every release.",
        icon: icon("M3 16.5h14M5.5 13.5v-3M10 13.5V4.5M14.5 13.5V8"),
        preview: latency,
      },
      {
        id: "automations",
        label: "Automations",
        href: "#automations",
        description: "Workflows that run on their own.",
        icon: icon("M11 2.75 4.5 11.5H10l-1 5.75L15.5 8.5H10z"),
        preview: steps(["Branch merged", "Run the checks", "Deploy to production"]),
      },
      {
        id: "security",
        label: "Security",
        href: "#security",
        description: "Decide who can see and ship what.",
        icon: icon("M10 2.75 16 5v4.75c0 3.5-2.5 6.25-6 7.5-3.5-1.25-6-4-6-7.5V5zM7.5 10l1.75 1.75L12.75 8"),
        preview: rows([
          ["Maya", "Owner"],
          ["Jonas", "Can deploy"],
          ["Priya", "Can view"],
        ]),
      },
    ],
  },
  {
    id: "resources",
    label: "Resources",
    links: [
      {
        id: "docs",
        label: "Docs",
        href: "#docs",
        description: "Guides and API reference.",
        icon: icon(
          "M10 5.5C8.5 4.25 6 3.75 3 4v11.5c3-.25 5.5.25 7 1.5 1.5-1.25 4-1.75 7-1.5V4c-3-.25-5.5.25-7 1.5zM10 5.5V17",
        ),
        preview: commands,
      },
      {
        id: "changelog",
        label: "Changelog",
        href: "#changelog",
        description: "What shipped this month.",
        icon: icon("M10 5.5V10l3 2M3.5 6.25a7.25 7.25 0 1 1-.75 4M3.25 3v3.5h3.5"),
        preview: rows([
          ["Preview links", "16 Dec"],
          ["Faster rollbacks", "9 Dec"],
          ["Audit export", "2 Dec"],
        ]),
      },
      {
        id: "community",
        label: "Community",
        href: "#community",
        description: "Ask and answer with others.",
        icon: icon("M3 4.5h10v7H7.5L4.5 14v-2.5H3zM15.5 8H17v7h-1.5v2.5L12.5 15H9.5"),
        preview: rows([
          ["Two regions, one database?", "6 replies"],
          ["Deploy from a monorepo", "4 replies"],
          ["Rotate a secret safely", "9 replies"],
        ]),
      },
    ],
  },
  {
    id: "pricing",
    label: "Pricing",
    href: "#pricing",
    description: "Start free and pay when your team grows.",
    preview: rows([
      ["Hobby", "Free"],
      ["Team", "$20 a month"],
      ["Company", "Talk to us"],
    ]),
  },
  {
    id: "customers",
    label: "Customers",
    href: "#customers",
    description: "Teams that ship with Meridian every day.",
    preview: rows([
      ["Fieldwork", "Maps"],
      ["Oak & Iron", "Furniture"],
      ["Papertrail", "Accounting"],
    ]),
  },
]
const actions: NavbarAction[] = [
  { id: "sign-in", label: "Sign in", href: "#sign-in", variant: "ghost" },
  { id: "get-started", label: "Get started", href: "#get-started" },
]
const pages = new Map(items.flatMap((item) => ("links" in item ? item.links : [item])).map((link) => [link.id, link]))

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

const FRAME: JSX.CSSProperties = {
  width: "min(100%, 60rem)",
  border: "1px solid var(--sd-border)",
  "border-radius": "var(--sd-radius-lg)",
  background: "var(--sd-bg)",
  overflow: "clip",
}
const PAGE: JSX.CSSProperties = {
  display: "grid",
  "align-content": "center",
  gap: "2rem",
  "min-height": "24rem",
  "box-sizing": "border-box",
  padding: "2rem 1.5rem",
  "text-align": "center",
}
const TITLE: JSX.CSSProperties = {
  margin: "0 0 0.5rem",
  "font-size": "2rem",
  "font-weight": "600",
  "line-height": "1.2",
  "letter-spacing": "-0.02em",
}

export function Example() {
  const [current, setCurrent] = createSignal("pricing")
  const page = () => pages.get(current())!
  return (
    <div style={FRAME}>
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
        motion="pill"
        label="Site"
      />
      <div style={PAGE}>
        <div>
          <h2 style={TITLE}>{page().label}</h2>
          <p style={{ ...QUIET, margin: "0" }}>{page().description}</p>
        </div>
        <div>{page().preview?.()}</div>
      </div>
    </div>
  )
}
