import { htmlBuild } from "./starter-html.ts"
import { themeCss } from "./theme-settings.ts"
import { viteConfig } from "./vite-config.ts"
import { FRAMEWORK_INFO, TOKEN_SYSTEM_INFO, itemHref, type Framework, type TokenSystem } from "./catalog.ts"
import { primitiveNote } from "../../sodium/registry/primitive-notes.ts"
import { starterExample, starterLink, type Starter } from "./starter.ts"
import { projectConfig, projectFilename } from "./starter-config.ts"
import { pageStyles, type PageLayout } from "./starter-layout.ts"
import type { compileDistribution } from "../../sodium/scripts/distribution.ts"
import sitePackage from "../../package.json" with { type: "json" }
import sodiumPackage from "../../sodium/package.json" with { type: "json" }

const versions = sodiumPackage.devDependencies
const linkLimit = 5

type Items = ReturnType<typeof compileDistribution>["items"]
export type StarterSnapshot = { schema: 1; framework: Framework; items: Items }

const pretty = (data: unknown) => JSON.stringify(data, null, 2) + "\n"

const restoreGuide = (origin: string) =>
  `To reopen this selection, layout and theme, import \`${projectFilename}\` in [Projects](${origin}/starter#projects). Changes to source files stay in your local app.`

function manifest(framework: Framework, tailwind: boolean, dependencies: Set<string>) {
  const react = framework === "react"
  const plugin = react ? "@vitejs/plugin-react" : "@solidjs/vite-plugin"
  return pretty({
    name: "sodium-starter",
    private: true,
    type: "module",
    scripts: {
      dev: "vite",
      "dev:agent": "vite --mode agent",
      build: "tsc --noEmit && vite build",
      "build:html": "tsc --noEmit && node scripts/build-html.mjs",
      preview: "vite preview",
    },
    dependencies: {
      "@fontsource-variable/geist": sitePackage.dependencies["@fontsource-variable/geist"],
      "@fontsource-variable/geist-mono": sitePackage.dependencies["@fontsource-variable/geist-mono"],
      ...Object.fromEntries(
        [...dependencies].sort().map((spec) => {
          const at = spec.lastIndexOf("@")
          return at > 0 ? [spec.slice(0, at), spec.slice(at + 1)] : [spec, "*"]
        }),
      ),
    },
    devDependencies: {
      [plugin]: versions[plugin],
      "@types/node": versions["@types/node"],
      ...(react ? { "@types/react": versions["@types/react"], "@types/react-dom": versions["@types/react-dom"] } : {}),
      ...(tailwind ? { "@tailwindcss/vite": "^4.0.0", tailwindcss: "^4.0.0" } : {}),
      typescript: versions.typescript,
      vite: versions.vite,
    },
  })
}

function tsConfig(framework: Framework) {
  return pretty({
    compilerOptions: {
      target: "ES2023",
      module: "ESNext",
      moduleResolution: "bundler",
      lib: ["ES2023", "DOM", "DOM.Iterable"],
      jsx: framework === "react" ? "react-jsx" : "preserve",
      ...(framework === "solid" ? { jsxImportSource: "@solidjs/web" } : {}),
      paths: { "@/*": ["./src/*"] },
      types: ["vite/client", "node"],
      strict: true,
      skipLibCheck: true,
      noEmit: true,
      isolatedModules: true,
      verbatimModuleSyntax: true,
      allowImportingTsExtensions: true,
    },
    include: ["src", "vite.config.ts"],
  })
}

function devAgent(framework: Framework) {
  return `import { elementOf } from "@ui-sdk/core/observe"
import { createAgent } from "${FRAMEWORK_INFO[framework].agentImport}"

Object.assign(window, { sodiumAgent: createAgent(), sodiumElementOf: elementOf })
`
}

type Demo = { title: string; id: string; href: string; template: boolean }

function pageSource(layout: PageLayout, demos: Demo[], framework: Framework) {
  const cls = framework === "react" ? "className" : "class"
  const sections = demos.map(({ title, id, template }, index) => {
    const name = id.replace(/(^|[-/])(\w)/g, (_, _prefix, letter: string) => letter.toUpperCase()) + "Example"
    return {
      imported: `import { Example as ${name} } from "./examples/${id}"`,
      element: `        <section aria-label={${JSON.stringify(title)}} data-span="${layout.widths[id] ?? 12}">
          <${name}${template && (index > 0 || layout.heading.trim()) ? " headingLevel={2}" : ""} />
        </section>`,
    }
  })
  return `${sections.map(({ imported }) => imported).join("\n")}
import "./styles/sodium-page.css"

export function SodiumPage() {
  return (
    <div ${cls}="sodium-page" data-gap="${layout.gap}">${layout.heading.trim() ? `\n      <h1>{${JSON.stringify(layout.heading.trim())}}</h1>` : ""}
      <div ${cls}="sodium-grid">
${sections.map(({ element }) => element).join("\n")}
      </div>
    </div>
  )
}
`
}

function entry(starter: Starter, demos: Demo[]) {
  const react = starter.framework === "react"
  const style = TOKEN_SYSTEM_INFO[starter.tokens].stylesheet.replace(/^src\//, "./")
  const many = !starter.page && demos.length > 1
  const compact = many && demos.length > linkLimit
  const pages = demos.map(
    ({ id, title, template }) =>
      `  { id: ${JSON.stringify(id)}, title: ${JSON.stringify(title)}, template: ${template}, load: () => import("./examples/${id}") },`,
  )
  const gallery = starter.page
    ? `import { SodiumPage } from "./sodium-page"\n`
    : many
      ? `
const pages = [
${pages.join("\n")}
]

const id = new URLSearchParams(location.search).get("example")
const current = pages.find((page) => page.id === id) ?? pages[${demos.findIndex((demo) => demo.id === starter.show)}]
const { Example } = await current.load()
document.title = current.title
${
  compact
    ? `
const position = pages.indexOf(current)
const relative = (offset: number) => "?example=" + encodeURIComponent(pages[(position + offset + pages.length) % pages.length].id)
`
    : ""
}`
      : `import { Example } from "./examples/${demos[0].id}"\n`
  const menu = compact
    ? `
      <nav aria-label="Examples">
        <a href={relative(-1)} aria-label="Previous example">←</a>
        <select
          aria-label="Choose example"
          ${react ? "defaultValue" : "value"}={current.id}
          onChange={(event) => { location.search = "?example=" + encodeURIComponent(event.currentTarget.value) }}
        >
          {pages.map((page) => (
            <option${react ? " key={page.id}" : ""} value={page.id}>{page.title}</option>
          ))}
        </select>
        <span>{position + 1} / {pages.length}</span>
        <a href={relative(1)} aria-label="Next example">→</a>
      </nav>`
    : many
      ? `
      <nav aria-label="Examples">
        {pages.map((page) => (
          <a${react ? " key={page.id}" : ""} href={\`?example=\${encodeURIComponent(page.id)}\`} aria-current={page === current ? "page" : undefined}>
            {page.title}
          </a>
        ))}
      </nav>`
      : ""
  const layout = starter.page
    ? ""
    : many
      ? ' data-template={current.template ? "" : undefined}'
      : demos[0].template
        ? ' data-template=""'
        : ""
  return `${react ? 'import { createRoot } from "react-dom/client"' : 'import { render } from "@solidjs/web"'}
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import "${style}"
import "./app.css"
${gallery}
if (import.meta.env.DEV && import.meta.env.MODE === "agent") {
  await import("./agent")
}

function App() {
  return (
    <>${menu}
      <main${layout}>
        <${starter.page ? "SodiumPage" : "Example"} />
      </main>
    </>
  )
}

${react ? 'createRoot(document.getElementById("app")!).render(<App />)' : 'render(() => <App />, document.getElementById("app")!)'}
`
}

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="icon" href="data:," />
    <title>Sodium starter</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`

const bodyStyles = `body {
  margin: 0;
  color: var(--sd-fg);
  background: var(--sd-bg);
  font-family: var(--sd-font);
}
`

const styles = `
#app {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  min-height: 100svh;
}

#app > main {
  grid-row: 2;
}

#app > main:not([data-template]) {
  box-sizing: border-box;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  place-items: center;
  align-content: center;
  gap: 1rem;
  min-width: 0;
  padding: clamp(1rem, 4vw, 3rem);
}
`

const compactNavigation = `
#app > nav select {
  min-width: 0;
  width: min(20rem, 100%);
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--sd-border-control);
  border-radius: var(--sd-radius);
  background: var(--sd-surface);
  color: var(--sd-fg);
  font: 500 var(--sd-text-sm)/1.5 var(--sd-font);
}

#app > nav span {
  padding-inline: 0.5rem;
  color: var(--sd-muted-fg);
  white-space: nowrap;
  font: 400 var(--sd-text-xs)/1.5 var(--sd-font-mono);
}

#app > nav:has(select) {
  flex-wrap: nowrap;
  align-items: center;
  border-bottom: 1px solid var(--sd-border);
  padding: 0.75rem 0.5rem;
}
`

const navigation = `
#app > nav {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.25rem;
  padding: 1rem;
}

#app > nav a {
  padding: 0.5rem 0.75rem;
  border-radius: var(--sd-radius-sm);
  font: 500 var(--sd-text-sm)/1.5 var(--sd-font);
  color: var(--sd-muted-fg);
  text-decoration: none;
}

#app > nav a:is(:hover, [aria-current]) {
  background: var(--sd-muted);
  color: var(--sd-fg);
}
`

function sourceFiles(snapshot: StarterSnapshot, framework: Framework, tokens: TokenSystem) {
  if (snapshot.schema !== 1 || snapshot.framework !== framework) throw new Error("Unexpected registry format.")
  const installed = new Set<string>()
  const index = new Map(snapshot.items.map((item) => [item.name, item]))
  const files = new Map<string, string>()
  const dependencies = new Set<string>()
  const install = (name: string) => {
    const key = name === "theme" ? TOKEN_SYSTEM_INFO[tokens].themeItem : name
    if (installed.has(key)) return
    const item = index.get(key)
    if (!item) throw new Error("Missing registry item: " + key)
    installed.add(key)
    for (const dependency of item.registryDependencies) install(dependency)
    for (const spec of item.dependencies) dependencies.add(spec)
    for (const file of item.files) {
      if (!/^src\/(?:[\w-]+\/)*[\w-]+\.(?:tsx?|css)$/.test(file.target)) throw new Error("Unexpected file path.")
      if (files.has(file.target) && files.get(file.target) !== file.content)
        throw new Error("Conflicting source files.")
      files.set(file.target, file.content)
    }
  }
  return { files, dependencies, index, install }
}

export function primitiveFiles(
  name: string,
  framework: Framework,
  tokens: TokenSystem,
  snapshot: StarterSnapshot,
  license: string,
  origin: string,
) {
  const { files, dependencies, index, install } = sourceFiles(snapshot, framework, tokens)
  const item = index.get(name)
  if (item?.meta.layer !== "primitive" || !item.demos) throw new Error("Primitive unavailable. Reload and try again.")
  const example = item.demos.example
  install(name)
  for (const dependency of example.dependencies) install(dependency)
  const stylesheet = TOKEN_SYSTEM_INFO[tokens].stylesheet
  const note = primitiveNote(name)
  files.set("src/example.ts", example.code.replaceAll('"@/lib/', '"./lib/'))
  files.set("LICENSE", license)
  files.set(
    "README.md",
    [
      "# " + item.title,
      "",
      item.description,
      "",
      "Copy the files in `src/lib/` into your app. Keep their relative paths. The same TypeScript works with React and Solid.",
      "",
      ...(dependencies.size
        ? ["Install any missing dependencies.", "", "```sh", "npm install " + [...dependencies].join(" "), "```", ""]
        : []),
      ...(files.has(stylesheet)
        ? [
            `Use \`${stylesheet}\` as your ${TOKEN_SYSTEM_INFO[tokens].label} theme entry if you do not already have one.`,
            "",
          ]
        : []),
      "See `src/example.ts` for usage.",
      "",
      ...(note ? [note, ""] : []),
      `[View documentation](${origin}${item.meta.resources.page})`,
      "",
    ].join("\n"),
  )
  return files
}

function integrationGuide(starter: Starter, demos: Demo[], dependencies: Set<string>, origin: string) {
  const { framework, tokens, appearance } = starter
  const theme = TOKEN_SYSTEM_INFO[tokens]
  const frameworkPackages = FRAMEWORK_INFO[framework].dependencies.filter((name) => !name.startsWith("@ui-sdk/"))
  const packages = [...dependencies].filter((name) => !frameworkPackages.includes(name)).sort()
  return [
    "# Add Sodium to an existing app",
    "",
    `This selection uses ${frameworkPackages.map((spec) => "`" + spec + "`").join(" and ")} with ${theme.label}.`,
    "",
    "## Install missing packages",
    "",
    "Keep compatible dependencies that are already installed. Use your project's package manager.",
    "",
    "```sh",
    "npm install " + packages.join(" "),
    "```",
    "",
    "## Merge the source",
    "",
    "1. Copy the contents of `src/` into your source directory. Compare existing files before merging. Keep `SODIUM-LICENSE.txt` with the source.",
    "2. Map `@/` to your source directory in TypeScript and your bundler, or adapt the imports to your existing alias.",
    tokens === "tailwind"
      ? `3. Merge \`${theme.stylesheet}\` with your Tailwind v4 entry. It imports Tailwind, so keep only one Tailwind import. Preserve the layer order.`
      : `3. Import \`${theme.stylesheet}\` once from your app entry.`,
    ...(appearance ? ["4. Load `src/styles/sodium-overrides.css` after the theme for your custom settings."] : []),
    ...(starter.page
      ? [
          "",
          "Import `SodiumPage` from `src/sodium-page.tsx` and render `<SodiumPage />` inside your route. The component imports its own layout CSS.",
        ]
      : []),
    "",
    "## Examples",
    "",
    "Each file exports `Example`. Adapt the fixture data and callbacks to your app.",
    "",
    ...demos.map((demo) => `- [${demo.title}](${origin}${demo.href}) in \`src/examples/${demo.id}.tsx\``),
    "",
    restoreGuide(origin),
    "",
    `[Edit selection](${origin}${starterLink(starter)}) · [Setup guide](${origin}/docs)`,
    "",
  ].join("\n")
}

export function starterFiles(starter: Starter, snapshot: StarterSnapshot, license: string, origin: string) {
  if (!starter.items.length) throw new Error("Choose at least one example.")
  const { files, dependencies, index, install } = sourceFiles(snapshot, starter.framework, starter.tokens)
  const demos = starter.items.map((id) => {
    const selection = starterExample(id)
    if (!selection) throw new Error("Unknown example: " + id)
    const { item, variant, title } = selection
    const sources = index.get(item.name)?.demos
    const demo = variant ? sources?.variants.find((example) => example.name === variant) : sources?.example
    if (!demo) throw new Error("Example unavailable. Reload and try again.")
    install(item.name)
    for (const dependency of demo.dependencies) install(dependency)
    files.set(`src/examples/${id}.tsx`, demo.code.trimEnd() + "\n")
    return {
      id,
      title,
      href: itemHref(item) + (variant ? "#variant-" + variant : ""),
      template: item.layer === "template",
    }
  })
  const { framework, tokens } = starter
  files.set(projectFilename, pretty(projectConfig(starter)))
  if (starter.page) {
    files.set("src/sodium-page.tsx", pageSource(starter.page, demos, framework))
    files.set("src/styles/sodium-page.css", pageStyles)
  }
  if (starter.sourceOnly) {
    if (starter.appearance) files.set("src/styles/sodium-overrides.css", themeCss(starter.appearance) + "\n")
    files.set("SODIUM-LICENSE.txt", license)
    files.set("SODIUM.md", integrationGuide(starter, demos, dependencies, origin))
    return files
  }
  const tailwind = tokens === "tailwind"
  files.set("package.json", manifest(framework, tailwind, dependencies))
  files.set("tsconfig.json", tsConfig(framework))
  files.set("vite.config.ts", viteConfig(framework, tailwind))
  files.set("index.html", html)
  files.set("src/main.tsx", entry(starter, demos))
  files.set("scripts/build-html.mjs", htmlBuild)
  files.set("src/agent.ts", devAgent(framework))
  const overrides = starter.appearance ? themeCss(starter.appearance) + "\n\n" : ""
  files.set(
    "src/app.css",
    overrides +
      bodyStyles +
      (starter.page
        ? ""
        : styles + (demos.length > 1 ? navigation : "") + (demos.length > linkLimit ? compactNavigation : "")),
  )
  files.set(".gitignore", "node_modules/\ndist/\n*.local\n")
  files.set("LICENSE", license)
  files.set(
    "README.md",
    [
      "# Sodium starter",
      "",
      `A ${FRAMEWORK_INFO[framework].label} project using Vite and ${TOKEN_SYSTEM_INFO[tokens].label}. Use Node.js 26.`,
      "",
      "```sh",
      "npm install",
      "npm run dev",
      "```",
      "",
      "Run `npm run build` to type-check and create the production build in `dist/`.",
      "",
      ...(starter.page
        ? [
            "Edit `src/sodium-page.tsx` to change the page heading, section order and column spans. The layout stacks below 640px of available space. Adjust spacing and the breakpoint in `src/styles/sodium-page.css`.",
            "",
          ]
        : []),
      "Run `npm run build:html` to make a single `dist/sodium.html` file with the examples, scripts, styles, fonts and license notices. Open it directly in a browser. External links and any services you add still need a connection.",
      "",
      ...(starter.appearance
        ? [
            "Your theme overrides are at the top of `src/app.css`. The primary color follows the current light or dark scheme.",
            "",
          ]
        : []),
      "## Inspect locally with an agent",
      "",
      `Run \`npm run dev:agent\` to enable the UI SDK bridge for [Sodium MCP](${origin}/docs/mcp). Open the local Vite URL with \`sodium_open\` to inspect the live controls. Use \`sodium_components\` with \`framework: "${framework}"\` to look up their source and usage.`,
      "",
      "This mode exposes component state and actions to scripts running on the page. Use it only with trusted local code and sample data. Normal development and production builds leave it off.",
      "",
      "Geist and Geist Mono are bundled locally through Fontsource. Their faces are loaded in `src/main.tsx`.",
      "",
      "## Examples",
      "",
      ...demos.map((demo) => `- [${demo.title}](${origin}${demo.href}) in \`src/examples/${demo.id}.tsx\``),
      "",
      "Edit the example data and callbacks in `src/examples/`. The demos use local fixtures. Connect your own services before deploying them.",
      "",
      `The UI source lives in \`src/components/ui/\`. Import \`${TOKEN_SYSTEM_INFO[tokens].stylesheet}\` once, as in \`src/main.tsx\`. The \`@/\` alias points to \`src/\`.`,
      "",
      restoreGuide(origin),
      "",
      `[Edit this starter](${origin}${starterLink(starter)}) · [Sodium documentation](${origin}/docs)`,
      "",
    ].join("\n"),
  )
  return files
}
