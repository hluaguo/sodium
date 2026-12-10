/**
 * Docs guides without their pages, so the build can read them from Node:
 * sidebar, search, page titles, sitemap and the prerendered HTML all share it.
 */
export const GUIDE_GROUPS = ["Overview", "Tools"] as const

export type GuideMeta = {
  group: (typeof GUIDE_GROUPS)[number]
  href: string
  title: string
  detail: string
  /** Search-result and link-preview summary: one or two full sentences. */
  description: string
  keywords: string[]
  /** The Markdown agents should read for the same content. */
  markdown: string
}

export const GUIDE_META: GuideMeta[] = [
  {
    group: "Overview",
    href: "/docs",
    title: "Get Started",
    detail: "Set up Sodium by hand or with an agent",
    description:
      "Install Sodium in a React 19 or Solid 2 project: add UI SDK, copy the plain CSS or Tailwind v4 theme, then copy components from the registry by hand or with a coding agent.",
    keywords: ["installation", "install", "setup", "theme", "start", "vite"],
    markdown: "/llms.txt",
  },
  {
    group: "Overview",
    href: "/docs/introduction",
    title: "Introduction",
    detail: "How primitives, components, blocks and templates fit together",
    description:
      "Sodium is an MIT-licensed, copy-in library of React 19 and Solid 2 components and blocks on UI SDK, styled with one shared stylesheet, CSS tokens and data attributes.",
    keywords: [
      "architecture",
      "design",
      "philosophy",
      "primitives",
      "components",
      "blocks",
      "templates",
      "css",
      "tokens",
      "react",
      "solid",
      "ui sdk",
    ],
    markdown: "/llms.txt",
  },
  {
    group: "Overview",
    href: "/docs/agents",
    title: "Agent Bridge",
    detail: "Inspect component state and run actions by accessible name",
    description:
      "Use the UI SDK agent bridge to snapshot Sodium components by accessible name, read their state and run actions such as press or setValue from an AI agent.",
    keywords: ["agent", "agents", "bridge", "snapshot", "act", "llms", "registry", "ui sdk"],
    markdown: "/llms.txt",
  },
  {
    group: "Tools",
    href: "/docs/mcp",
    title: "Sodium MCP",
    detail: "Inspect layout defects and compare Chromium interaction filmstrips",
    description:
      "Sodium MCP is an open-source MCP server for agentic UI and motion design: inspect layout in Chromium, check hit-target stability and compare interaction filmstrips.",
    keywords: [
      "mcp",
      "inspect",
      "audit",
      "layout",
      "motion",
      "ui",
      "ux",
      "design",
      "filmstrip",
      "capture",
      "frame",
      "compare",
      "chromium",
      "agentic",
    ],
    markdown: "/sodium-mcp.md",
  },
]
