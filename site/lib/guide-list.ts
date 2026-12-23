import { publicSkills } from "../../skills/registry.ts"

export const GUIDE_GROUPS = ["Start here", "Foundations", "Agent tools"] as const

export type GuideMeta = {
  group: (typeof GUIDE_GROUPS)[number]
  href: string
  title: string
  pageTitle: string
  answers: { id: string; question: string; answer: string }[]
  related: [string, string][]
  prompt?: string
  detail: string
  description: string
  keywords: string[]
  markdown: string
}

export const GUIDE_META: GuideMeta[] = [
  {
    group: "Start here",
    href: "/docs",
    title: "Get Started",
    pageTitle: "Install Sodium UI in React or Solid with CSS or Tailwind",
    answers: [
      {
        id: "npm",
        question: "Do I install Sodium as an npm package?",
        answer:
          "Copy the component source and CSS into your project. Install the UI SDK packages for your framework and any npm dependencies listed by the registry item.",
      },
      {
        id: "missing-styles",
        question: "Why does my component look unstyled?",
        answer:
          "Check that the app imports the Sodium theme once and that the component’s relative CSS import resolves. Unlayered app styles take precedence over rules in @layer sodium.",
      },
    ],
    related: [
      ["/docs/design-tokens", "Browse design tokens"],
      ["/docs/theming", "Customize the theme"],
      ["/docs/motion", "Preview motion"],
    ],

    detail: "Set up Sodium by hand or with an agent",
    description:
      "Set up Sodium UI for React 19 or Solid 2. Add UI SDK, choose plain CSS or Tailwind v4, then copy components by hand or with a coding agent using Sodium MCP.",
    keywords: ["sodium ui", "installation", "install", "setup", "theme", "start", "vite"],
    markdown: "/llms.txt",
  },
  {
    group: "Start here",
    href: "/docs/introduction",
    title: "Introduction",
    pageTitle: "How the four layers of Sodium UI work",
    answers: [
      {
        id: "choose-a-layer",
        question: "Which layer should I use?",
        answer:
          "Choose a primitive for unstyled behavior, a component for a styled element, a block for a complete task and a template for a full page. Open Parts to see the direct dependencies of an item.",
      },
      {
        id: "shared-styles",
        question: "Can React and Solid share a Sodium theme?",
        answer:
          "Yes. React 19 and Solid 2 use separate TypeScript wrappers with the same CSS variables, part names and state attributes. Both can use one set of theme overrides.",
      },
    ],
    related: [
      ["/components/dialog", "Dialog"],
      ["/blocks/account-settings", "Account Settings"],
      ["/docs/theming", "Theming"],
    ],
    detail: "How primitives, components, blocks and templates fit together",
    description:
      "Follow a Sodium primitive into a styled component, a complete UI block and a page template. Explore the React 19 and Solid 2 source and shared CSS.",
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
    group: "Foundations",
    href: "/docs/design-tokens",
    title: "Design Tokens",
    pageTitle: "Design tokens for CSS and Tailwind v4",
    detail: "Copy CSS variables and Tailwind utilities from the theme",
    description:
      "Sodium design tokens are CSS variables shared by React and Solid. Browse light and dark colors, typography, radii, spacing, shadows and motion with Tailwind v4 equivalents.",
    keywords: ["variables", "colors", "fonts", "typography", "radii", "spacing", "shadows", "tailwind", "css"],
    markdown: "/docs/design-tokens.md",
    answers: [
      {
        id: "use-a-token",
        question: "How do I use a Sodium token in CSS?",
        answer:
          "Use var(--sd-fg) for text on var(--sd-bg). Both values follow the active theme. Use var(--sd-primary-fg) on var(--sd-primary) for a primary action.",
      },
      {
        id: "tailwind-utilities",
        question: "Which Tailwind classes match Sodium tokens?",
        answer:
          "With the Tailwind v4 theme installed, bg-sd-surface sets the surface color, text-sd-fg sets the foreground and rounded-sd applies the default radius. The utilities read the same CSS variables as Sodium components.",
      },
      {
        id: "spacing-scale",
        question: "How does the spacing scale work?",
        answer:
          "Sodium uses a 4px grid. At a 16px root font size, the small, medium and large control heights are 28px, 36px and 44px. Use block padding for the outer inset and block gap between sections.",
      },
    ],
    related: [
      ["/docs/theming", "Edit a theme"],
      ["/docs/motion", "Compare easing curves"],
      ["/components/button", "Button"],
    ],
    prompt:
      "Inspect this app’s Sodium theme. Replace hard-coded surface, text and border colors in one form with the matching Sodium tokens. Check the result in light and dark mode and list the changes.",
  },
  {
    group: "Foundations",
    href: "/docs/theming",
    title: "Theme Studio",
    pageTitle: "Sodium UI Theme Studio for CSS and Tailwind v4",
    detail: "Customize a preset and share a light and dark theme",
    description:
      "Tune a Sodium UI preset in light and dark mode. Share a link or export CSS, Tailwind v4 or an agent prompt.",
    keywords: ["theming", "presets", "dark mode", "light", "customize", "radius", "css", "tailwind", "color scheme"],
    markdown: "/docs/theming.md",
    answers: [
      {
        id: "share-theme",
        question: "What does a theme link include?",
        answer:
          "The link includes your preset and slider values for both modes. The project name and sync setting stay in the preview.",
      },
      {
        id: "apply-theme",
        question: "Where do I put my theme overrides?",
        answer:
          "Import the Sodium stylesheet once. Put the generated rules in unlayered app CSS after that import. The same overrides work with the plain CSS and Tailwind v4 entries.",
      },
      {
        id: "dark-mode",
        question: "How do I switch between light, dark and system mode?",
        answer:
          "Set data-theme to dark or light on the html element to force a mode. Remove the attribute to follow prefers-color-scheme. Keep the system rule scoped so it respects an explicit light choice.",
      },
      {
        id: "scope",
        question: "How do I style just one part of the app?",
        answer:
          "Declare a token on the nearest shared parent. For example, .toolbar { --sd-radius: 0.5rem; } changes the corners of standard buttons and inputs inside that toolbar. Overlays rendered outside it inherit from their own ancestors.",
      },
    ],
    related: [
      ["/docs/design-tokens", "All design tokens"],
      ["/components/input", "Input"],
      ["/components/button", "Button"],
    ],
  },
  {
    group: "Foundations",
    href: "/docs/motion",
    title: "Motion",
    pageTitle: "CSS easing, spring curves and reduced motion",
    detail: "Replay easing curves and compare reduced motion",
    description:
      "Compare Sodium’s CSS easing and spring curves at normal or slow speed. Copy a motion example that replaces movement with a fade for prefers-reduced-motion.",
    keywords: ["animation", "transition", "spring", "duration", "easing", "accessibility", "reduced motion"],
    markdown: "/docs/motion.md",
    answers: [
      {
        id: "choose-easing",
        question: "Which easing curve should I use?",
        answer:
          "Use --sd-ease for an entrance and --sd-ease-in for an exit. Use --sd-spring-soft for a selection indicator that stops at its target. Reserve the slight overshoot of --sd-spring for small tactile controls such as switches.",
      },
      {
        id: "touch",
        question: "Why does the same transition take longer on a phone?",
        answer:
          "Sodium increases several duration tokens at widths up to 640px or with a coarse pointer. The default duration changes from 220ms to 320ms. Use the token so your transition follows the device settings.",
      },
      {
        id: "reduced-motion",
        question: "How do I support reduced motion in CSS?",
        answer:
          "Start with an opacity fade. Add movement only inside prefers-reduced-motion: no-preference. Sodium reduces durations to 150ms and removes delays, but custom transforms and loops still need their own motion guard.",
      },
    ],
    related: [
      ["/templates/motion-studio", "Motion Studio"],
      ["/components/easing-editor", "Easing Editor"],
      ["/components/switch", "Switch"],
      ["/components/tabs", "Tabs"],
      ["/components/slat-reveal", "Slat Reveal"],
      ["/docs/mcp", "Record a transition"],
    ],
    prompt:
      "Use Sodium motion tokens for a selection indicator. Keep its click targets stationary. Record a normal selection and a reduced-motion selection in Chromium and verify that the reduced version only fades.",
  },
  {
    group: "Agent tools",
    href: "/docs/agents",
    title: "Agent Bridge",
    pageTitle: "Inspect and operate UI controls with the Agent Bridge",
    answers: [
      {
        id: "missing-control",
        question: "Why is a control missing from the agent snapshot?",
        answer:
          "Check that the control is mounted, has an accessible name and sits outside any subtree marked data-agent-hidden. Create the bridge before rendering controls and share one UI SDK core instance.",
      },
      {
        id: "bridge-or-mcp",
        question: "When do I use the Agent Bridge or Sodium MCP?",
        answer:
          "Use the Agent Bridge to read state and run named component actions. Use Sodium MCP to record physical browser inputs and inspect the layout or motion between frames.",
      },
    ],
    related: [
      ["/docs/mcp", "Record a browser interaction"],
      ["/components/button", "Button"],
    ],
    detail: "Inspect component state and run actions by accessible name",
    description:
      "Use the UI SDK agent bridge to snapshot Sodium components by accessible name, read their state and run actions such as press or setValue from an AI agent.",
    keywords: ["agent", "agents", "bridge", "snapshot", "act", "llms", "registry", "ui sdk"],
    markdown: "/llms.txt",
  },
  {
    group: "Agent tools",
    href: "/docs/mcp",
    title: "Sodium MCP",
    pageTitle: "Sodium MCP for browser interaction and motion testing",
    answers: [
      {
        id: "framework",
        question: "Does Sodium MCP require Sodium components?",
        answer:
          "No. Sodium MCP can inspect a page in local Chromium using browser roles and accessible names. A UI SDK bridge adds component state and named actions when the page exposes one.",
      },
      {
        id: "compare-motion",
        question: "How do I check reduced motion with Sodium MCP?",
        answer:
          "Capture the same interaction twice at the same viewport. Set reduced_motion to true on the second sodium_open call. Compare the recordings at matching timestamps to check for unwanted movement.",
      },
      {
        id: "inspect-document",
        question: "Can I compare the page before and after JavaScript runs?",
        answer:
          "Open the URL directly. If your server offers the document option on sodium_inspect, enable it to compare the original HTML with the live title, description, canonical link, robots directives and structured data. Enable performance to see the largest assets.",
      },
    ],
    related: [
      ["/docs/skills", "Agent skills"],
      ["/docs/motion", "Motion and reduced motion"],
      ["/docs/agents", "Agent Bridge"],
      ["/components/slat-reveal", "Slat Reveal"],
    ],
    detail: "Inspect layout defects and compare Chromium interaction filmstrips",
    description:
      "Use Sodium MCP to record clicks, hovers and keypresses in local Chromium from your coding agent. Inspect layout shifts and compare motion in Sodium UI or any web app.",
    keywords: [
      "mcp",
      "inspect",
      "audit",
      "accessibility",
      "contrast",
      "pixel diff",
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
  {
    group: "Agent tools",
    href: "/docs/skills",
    title: "Agent Skills",
    pageTitle: "Agent skills for UI motion, design and browser testing",
    detail: "Install skills for motion fixes, visual references, UI reviews, browser recordings and product videos",
    description:
      "Install skills that teach Claude Code, Codex or Cursor to fix janky motion, improve an interface or record a browser interaction. Run a command, then try the prompt.",
    keywords: [
      "skills",
      "design",
      "install",
      "audit",
      "reference",
      "recording",
      "video",
      "launch film",
      "mp4",
      ...publicSkills.map((skill) => skill.name),
    ],
    markdown: "/docs/skills.md",
    answers: [
      {
        id: "connect-mcp",
        question: "Which skills need Sodium MCP?",
        answer:
          "Only sodium-mcp requires a connected server. The sodium-cli skill runs from a terminal. For product videos, sodium-motion can use the CLI, a connected server or footage you supply. The design skills and review-motion also work from source, though a browser is needed to confirm how a change feels.",
      },
      {
        id: "combine-skills",
        question: "How do I use the two design skills together?",
        answer:
          "Start with extract-taste to turn a reference into a style study. Give that study and a concrete task to improve-ui, such as making a checkout form easier to complete on a phone.",
      },
    ],
    related: [
      ["/docs/mcp#connect", "Connect Sodium MCP"],
      ["/docs/design-tokens", "Design tokens"],
    ],
  },
]

export const mcpConfig = { mcpServers: { "sodium-mcp": { command: "npx", args: ["-y", "sodium-mcp@0.4.0"] } } }
const { command, args } = mcpConfig.mcpServers["sodium-mcp"]
const addServer = `mcp add sodium-mcp -- ${command} ${args.join(" ")}`
export const mcpSetup =
  "Use Node.js 22.18 or later. Browser tools also need Chrome or Chromium. Run the command for your client or copy the JSON into its stdio configuration."
export const mcpConnections = [
  { title: "Claude Code", text: `claude ${addServer}`, language: "bash" },
  { title: "Codex", text: `codex ${addServer}`, language: "bash" },
  { title: "Stdio JSON", text: JSON.stringify(mcpConfig, null, 2), language: "json" },
]
