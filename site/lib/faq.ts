export type FaqEntry = { id: string; question: string; answer: string }

export const FAQ: FaqEntry[] = [
  {
    id: "what",
    question: "What is Sodium?",
    answer:
      "Sodium brings React and Solid interfaces and editable product films into one library. Try a component, inspect the motion in Frames and give your agent the source to adapt both.",
  },
  {
    id: "free",
    question: "Is Sodium free and open source?",
    answer:
      "Sodium is free and open source: its components, blocks, examples and styles use the MIT license, and the underlying ui-sdk packages use Apache-2.0.",
  },
  {
    id: "install",
    question: "How do I install Sodium?",
    answer:
      "Run npx sodium-mcp add with the name of a component, block or film. It copies the TypeScript, CSS and theme into your app and prints the UI SDK packages to install. React projects can also use the shadcn CLI.",
  },
  {
    id: "frames",
    question: "How do I turn an interaction into a film?",
    answer:
      "Choose a motion example in Frames and select Add with CLI. The command copies editable TypeScript and artwork into your project. Some UI pages include a Related Frame link so you can start from the same gesture.",
  },
  {
    id: "frames-agents",
    question: "Can my agent change the timing?",
    answer:
      "Yes. The library index at /library.json pairs interfaces with films. For pieces with named timing marks, the Frames CLI lets your agent move a cut, replace a shot or compare two edits while keeping the rest of the sequence in sync.",
  },
  {
    id: "shadcn",
    question: "Is Sodium a shadcn/ui alternative?",
    answer:
      "Sodium is an alternative to shadcn/ui that supports both React and SolidJS, with motion effects and typed agent actions. It is compatible with the shadcn CLI and registry format.",
  },
  {
    id: "next",
    question: "Does Sodium work with Next.js?",
    answer:
      'Sodium React components are marked "use client" for use in the Next.js App Router. Sodium also works with Vite.',
  },
  {
    id: "solid",
    question: "Does Sodium support SolidJS?",
    answer: "Sodium provides native Solid 2 components as well as React 19 components, with shared styles.",
  },
  {
    id: "typescript",
    question: "Does Sodium support TypeScript?",
    answer:
      "Sodium provides TypeScript source code for its React and SolidJS components, so you can use typed props and actions in your app.",
  },
  {
    id: "tailwind",
    question: "Does Sodium work with Tailwind CSS?",
    answer:
      "Sodium supports Tailwind CSS v4 and provides a plain CSS theme generated from the same design tokens, so Tailwind is optional.",
  },
  {
    id: "accessibility",
    question: "Are Sodium components accessible?",
    answer:
      "Sodium uses ui-sdk to provide keyboard navigation, WAI-ARIA patterns, and roles and states for assistive technologies such as screen readers.",
  },
  {
    id: "animation",
    question: "Does Sodium have animated components?",
    answer:
      "Sodium offers animated React and SolidJS components and motion effects without a Framer Motion dependency and respects prefers-reduced-motion.",
  },
  {
    id: "dark",
    question: "Does Sodium have dark mode?",
    answer:
      "Sodium includes light and dark themes with shared design tokens and supports the system dark mode preference.",
  },
  {
    id: "customize",
    question: "Can I customize Sodium's styles?",
    answer:
      "Sodium gives you the source code to customize in your own project, with CSS variables and design tokens for styling components.",
  },
  {
    id: "blocks",
    question: "What can I build with Sodium blocks?",
    answer:
      "Sodium blocks provide copy-paste UI for dashboards, admin panels, AI agent interfaces, ecommerce, sign-in flows and account settings.",
  },
  {
    id: "agents",
    question: "Can AI coding agents use Sodium?",
    answer:
      "Sodium exposes typed agent actions through its sodiumAgent.snapshot() and act bridge, publishes llms.txt and llms-full.txt, and provides an MCP server for AI coding agents.",
  },
]
