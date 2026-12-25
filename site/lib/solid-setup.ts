import type { TokenSystem } from "./catalog.ts"

export const SOLID_TITLE = "UI for your Solid 2 app"
export const SOLID_INTRO =
  "Buttons, dialogs, menus and whole sections written in Solid 2. Each piece is copied into your project as TypeScript and plain CSS, so you can read it and change it."

export type SetupStep = { title: string; blocks: { file?: string; text: string }[] }

export const addPieces = (...names: string[]) =>
  `npx shadcn@latest add ${names.map((name) => "@sodium/" + name).join(" ")}`

export const solidSteps = (origin: string, tokens: TokenSystem): SetupStep[] => [
  {
    title: "Tell the shadcn command where Sodium lives. Run this beside package.json.",
    blocks: [{ text: `curl -O ${origin}/r/solid/components.json` }],
  },
  {
    title: "Add the @/ shortcut, and keep one copy of UI SDK in development.",
    blocks: [
      { file: "tsconfig.json · compilerOptions", text: `"paths": { "@/*": ["./src/*"] },` },
      {
        file: "vite.config.ts · defineConfig",
        text: `resolve: { tsconfigPaths: true },\noptimizeDeps: { exclude: ["@ui-sdk/core"] },`,
      },
    ],
  },
  {
    title: "Add a piece. This also installs the packages it needs.",
    blocks: [{ text: tokens === "tailwind" ? addPieces("theme-tailwind", "button") : addPieces("button") }],
  },
  tokens === "tailwind"
    ? {
        title: "Replace the Tailwind import with the Sodium one, which includes Tailwind.",
        blocks: [{ file: "src/App.css", text: `@import "./styles/sodium-tailwind.css";` }],
      }
    : {
        title: "Import the theme once.",
        blocks: [{ file: "src/App.tsx", text: `import "./styles/sodium.css"` }],
      },
]

export const solidUse = `import { Button } from "@/components/ui/button"

export default function Home() {
  return <Button onClick={() => alert("It works")}>Try me</Button>
}`

export const solidPieces = ["dialog", "menu", "select", "combobox", "tabs", "toast", "sign-in"]

export const solidChecked = {
  date: "25 December 2026",
  starters: "The basic, Tailwind and fullstack starters from create-solid 0.14",
  versions: "solid-js 2.0.6 and Vite 8.4",
  result: "type-check, build and run with a clean browser console",
}

export const solidNotes: { id: string; title: string; text: string }[] = [
  {
    id: "server-rendering",
    title: "Server rendering",
    text: "Pieces render on the server and hydrate in the browser. We checked Button, Dialog, Menu, Select and Sign In in Solid’s fullstack starter, in development and in the built Node server.",
  },
  {
    id: "existing-shadcn",
    title: "Already using shadcn",
    text: "Keep your components.json and copy only the registries entry into it. Without that entry, @sodium points to the React version.",
  },
  {
    id: "undo",
    title: "Change or remove a piece",
    text: "The files are yours. Edit them in src/components/ui, or delete them. Colors, corners and timing come from CSS variables in src/styles.",
  },
]

export const solidLibraries: { name: string; href: string; source: string; what: string; looks: string }[] = [
  {
    name: "Sodium",
    href: "/library",
    source: "https://github.com/hluaguo/sodium",
    what: "Components, sections and full pages, copied into your project",
    looks: "Styled, with plain CSS or Tailwind CSS 4",
  },
  {
    name: "Solid UI",
    href: "https://www.solid-ui.com",
    source: "https://github.com/stefan-karger/solid-ui",
    what: "A port of shadcn/ui, copied into your project",
    looks: "Styled, with Tailwind CSS 4.3 or later",
  },
  {
    name: "Kobalte",
    href: "https://kobalte.dev",
    source: "https://www.npmjs.com/package/@kobalte/core",
    what: "Accessible components from an npm package",
    looks: "Unstyled. You write the CSS",
  },
  {
    name: "Terracotta",
    href: "https://terracotta-docs.pages.dev",
    source: "https://www.npmjs.com/package/terracotta",
    what: "Headless components from an npm package",
    looks: "Unstyled. You write the CSS",
  },
  {
    name: "UI SDK",
    href: "https://ui-sdk.dev",
    source: "https://www.npmjs.com/package/@ui-sdk/solid",
    what: "The behavior underneath Sodium and Solid UI, still in beta",
    looks: "Unstyled. You write the CSS",
  },
]
