/**
 * After `vite build`, write one static HTML file per page so crawlers and
 * answer engines that don't run JavaScript still get a real page:
 *   dist/<path>.html   unique title, description, canonical, Open Graph,
 *                      JSON-LD and Markdown alternates, plus the page's content
 *                      inside #app (hidden once JavaScript runs; the app replaces it)
 *   dist/404.html      the app shell, served with a 404 status for unknown paths
 *   dist/sitemap.xml   with each page's last commit date
 *   dist/robots.txt
 * Files are `<path>.html`, not `<path>/index.html`, so Cloudflare serves them
 * at the same slash-less URLs the app links to.
 */
import { execFileSync } from "node:child_process"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname } from "node:path"
import { installPrompt } from "../sodium/registry/agent-docs.ts"
import {
  FRAMEWORK_INFO,
  FRAMEWORKS,
  getItem,
  resolveDependencies,
  TOKEN_SYSTEM_INFO,
  usageFor,
  type Framework,
  type RegistryItem,
} from "../sodium/registry/registry.ts"
import { variantsFor } from "../sodium/registry/variants.ts"
import {
  BLOCK_GROUPS,
  blockItems,
  COMPONENT_FAMILIES,
  familyItems,
  orderedBlocks,
  CATALOG_COMPONENTS,
  PRIMITIVES,
  primitiveConsumers,
  itemHref,
  TEMPLATES,
} from "../site/lib/discovery.ts"
import { FAQ } from "../site/lib/faq.ts"
import { GUIDE_META } from "../site/lib/guide-list.ts"
import {
  absoluteUrl,
  NOT_FOUND_TITLE,
  pageMeta,
  ROBOTS,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_ORIGIN,
  sitePaths,
  type PageMeta,
} from "../site/lib/seo.ts"

const dist = new URL("../dist/", import.meta.url)
const REPOSITORY = "https://github.com/hluaguo/sodium"
const LICENSE = "https://opensource.org/licenses/MIT"

const esc = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")
/** Registry prose uses Markdown code spans. */
const inline = (text: string) => esc(text).replace(/`([^`]+)`/g, "<code>$1</code>")
const code = (text: string, lang = "tsx") => `<pre><code class="language-${lang}">${esc(text)}</code></pre>`
const link = (href: string, text: string) => `<a href="${esc(href)}">${esc(text)}</a>`
const list = (items: string[]) => (items.length ? `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>` : "")
const itemPath = itemHref
const itemLink = (item: RegistryItem) => `${link(itemPath(item), item.title)}: ${inline(item.description)}`
const label = (framework: Framework) => FRAMEWORK_INFO[framework].label
const noun = (item: RegistryItem) =>
  item.layer === "template"
    ? "page template"
    : item.category === "Motion"
      ? "motion effect"
      : item.block
        ? "application block"
        : "component"

// ── Last modified ──────────────────────────────────────────────────────────

/**
 * The newest commit date of each file, from one `git log`. Merges are skipped:
 * `sodium/` was merged in with its own history, whose commits still name files
 * without the `sodium/` prefix, so lookups try that older path too. Empty
 * outside a git checkout, which leaves dates out.
 */
function commitDates() {
  const dates = new Map<string, string>()
  try {
    const log = execFileSync("git", ["log", "--no-merges", "--format=%x00%cI", "--name-only"], {
      cwd: new URL("..", import.meta.url),
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
    })
    let date = ""
    for (const line of log.split("\n")) {
      if (line.startsWith("\0")) date = line.slice(1)
      else if (line && !dates.has(line)) dates.set(line, date)
    }
  } catch {}
  return dates
}

const dates = commitDates()
const newest = (values: (string | undefined)[]) =>
  values.reduce<string | undefined>((a, b) => (b && (!a || Date.parse(b) > Date.parse(a)) ? b : a), undefined)
/** Newest commit among files, where a path ending in "/" means everything under it. */
function lastCommit(paths: string[]) {
  const patterns = paths.flatMap((p) => (p.startsWith("sodium/") ? [p, p.slice("sodium/".length)] : [p]))
  return newest(
    [...dates]
      .filter(([file]) => patterns.some((p) => (p.endsWith("/") ? file.startsWith(p) : file === p)))
      .map(([, d]) => d),
  )
}

/** An item changes with its source, examples and variants, not with every registry.ts edit. */
function itemModified(item: RegistryItem) {
  const sources = [...item.sharedFiles, ...Object.values(item.implementations ?? {}).flat()]
  return lastCommit([
    ...sources.map((file) => `sodium/registry/${file.path}`),
    ...FRAMEWORKS.flatMap((fw) => [
      `sodium/registry/${fw}/examples/${item.name}.tsx`,
      `sodium/registry/${fw}/variants/${item.name}/`,
    ]),
  ])
}

const modifiedCache = new Map<string, string | undefined>()
function modified(meta: PageMeta): string | undefined {
  if (modifiedCache.has(meta.path)) return modifiedCache.get(meta.path)
  let date: string | undefined
  switch (meta.kind) {
    case "component":
    case "block":
    case "template":
      date = itemModified(meta.item!)
      break
    case "templates":
      date = newest(TEMPLATES.map(itemModified))
      break
    case "components":
      date = newest(CATALOG_COMPONENTS.map(itemModified))
      break
    case "blocks":
      date = newest(orderedBlocks.map(itemModified))
      break
    case "primitives":
      date = newest([lastCommit(["site/pages/primitives.tsx"]), ...PRIMITIVES.map(itemModified)])
      break
    case "guide":
      date = lastCommit(["site/pages/guides.tsx", "site/lib/guide-list.ts"])
      break
    case "brand":
      date = lastCommit(["site/pages/brand.tsx", "site/lib/brand.tsx"])
      break
    default:
      date = newest([
        lastCommit(["site/pages/", "site/lib/faq.ts"]),
        ...sitePaths()
          .filter((path) => path !== meta.path)
          .map((path) => modified(pageMeta(path)!)),
      ])
  }
  modifiedCache.set(meta.path, date)
  return date
}

// ── Page content ───────────────────────────────────────────────────────────

function itemBody(item: RegistryItem) {
  // Lead with a standalone answer to "what is <item>?" that answer engines can quote.
  const group = item.block ? ` in the ${esc(item.block.group)} group` : ""
  const agents = item.agent ? " AI agents can read and operate it through the UI SDK agent bridge." : ""
  const out = [
    `<h1>${esc(item.title)}</h1>`,
    `<p>${inline(item.description)}</p>`,
    `<p>${esc(item.title)} is a free, MIT-licensed ${noun(item)}${group} from ${SITE_NAME}, with copy-in source for React 19 and Solid 2 built on UI SDK.${agents}</p>`,
  ]
  if (item.block) out.push(list(item.block.features.map(inline)))

  out.push(
    "<h2>Install</h2>",
    `<p>Sodium is copy-in: the source goes into your project. Follow ${link("/docs", "Get Started")} once, then write each registry item's files to their target paths, in order:</p>`,
    list(
      resolveDependencies(item.name).map(
        (dep) =>
          `${esc(dep.title)}: ${FRAMEWORKS.map((fw) => link(`/r/${fw}/${dep.name}.json`, `${label(fw)} JSON`)).join(" · ")}`,
      ),
    ),
    "<p>React projects with shadcn configured can run:</p>",
    code(`npx shadcn@latest add ${SITE_ORIGIN}/r/react/${item.name}.json`, "bash"),
    "<p>Or give a coding agent this prompt:</p>",
    code(installPrompt(item.name, SITE_ORIGIN, "react"), "text"),
  )

  const usages = FRAMEWORKS.map((fw) => [fw, usageFor(item, fw)] as const).filter(([, usage]) => usage)
  if (usages.length) {
    const parts = (item.parts ?? [item.title]).join(", ")
    out.push("<h2>Usage</h2>")
    for (const [fw, usage] of usages)
      out.push(`<h3>${label(fw)}</h3>`, code(`import { ${parts} } from "@/components/ui/${item.name}"\n\n${usage}`))
  }

  const variants = variantsFor(item.name)
  if (variants.length) out.push("<h2>Variants</h2>", list(variants.map((v) => esc(v.title))))

  if (item.props?.length) {
    out.push(
      "<h2>Props</h2>",
      "<table><thead><tr><th>Prop</th><th>Part</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody>",
      ...item.props.map(
        (p) =>
          `<tr><td><code>${esc(p.name)}</code></td><td>${esc(p.part ?? item.title)}</td><td><code>${esc(p.type)}</code></td><td>${p.default ? `<code>${esc(p.default)}</code>` : ""}</td><td>${inline(p.description)}</td></tr>`,
      ),
      "</tbody></table>",
    )
  }

  if (item.keyboard?.length) {
    out.push(
      "<h2>Keyboard</h2>",
      "<table><thead><tr><th>Keys</th><th>Action</th></tr></thead><tbody>",
      ...item.keyboard.map(([keys, action]) => `<tr><td>${inline(keys)}</td><td>${inline(action)}</td></tr>`),
      "</tbody></table>",
    )
  }

  if (item.agent) {
    const actions = item.agent.actions.map((a) => `<code>${esc(a)}</code>`).join(", ") || "none (read-only)"
    out.push(
      "<h2>Agents</h2>",
      `<p>Through the ${link("/docs/agents", "agent bridge")}, an AI agent can read ${esc(item.agent.reads.join(", "))} and run these actions: ${actions}.</p>`,
    )
    if (item.agent.note) out.push(`<p>${inline(item.agent.note)}</p>`)
  }

  const related = item.registryDependencies
    .map((name) => getItem(name))
    .filter((dep): dep is RegistryItem => dep?.type === "registry:ui")
  if (related.length) out.push(`<h2>${item.block ? "Built with" : "Uses"}</h2>`, list(related.map(itemLink)))

  out.push(
    "<h2>Docs for agents</h2>",
    list(FRAMEWORKS.map((fw) => link(`/r/${fw}/${item.name}.md`, `${item.title} for ${label(fw)} (Markdown)`))),
  )
  return out.join("\n")
}

function componentIndex(level: 2 | 3) {
  return COMPONENT_FAMILIES.map(
    (family) => `<h${level}>${esc(family)}</h${level}>\n${list(familyItems(family).map(itemLink))}`,
  ).join("\n")
}

function blockIndex(level: 2 | 3) {
  return BLOCK_GROUPS.map(
    (group) => `<h${level}>${esc(group)}</h${level}>\n${list(blockItems(group).map(itemLink))}`,
  ).join("\n")
}

const guideLinks = () => list(GUIDE_META.map((g) => `${link(g.href, g.title)}: ${esc(g.description)}`))

function guideBody(meta: PageMeta) {
  const guide = meta.guide!
  const out = [`<h1>${esc(guide.title)}</h1>`, `<p>${esc(guide.description)}</p>`]
  if (guide.href === "/docs") {
    out.push(
      "<h2>With an agent</h2>",
      code(
        `Read ${SITE_ORIGIN}/llms.txt. Set up Sodium in this React project with the CSS token system (theme). Import ${TOKEN_SYSTEM_INFO.css.stylesheet} and add Button, Input and Dialog from the react registry.`,
        "text",
      ),
      "<h2>By hand</h2>",
    )
    for (const fw of FRAMEWORKS) {
      out.push(
        `<h3>${label(fw)}</h3>`,
        code(`npm install ${FRAMEWORK_INFO[fw].packages.join(" ")}`, "bash"),
        `<p>Write the theme from ${link(`/r/${fw}/theme.json`, "theme.json")} to <code>${TOKEN_SYSTEM_INFO.css.stylesheet}</code> (or ${link(`/r/${fw}/theme-tailwind.json`, "theme-tailwind.json")} for Tailwind v4) and import it once.</p>`,
      )
    }
    out.push(
      "<p>With Vite, exclude the shared UI SDK runtime from pre-bundling and resolve <code>@/</code> to <code>src/</code>:</p>",
      code(`optimizeDeps: { exclude: ["@ui-sdk/core"] },\nresolve: { alias: { "@": "/src" } },`, "ts"),
      `<p>Then choose a ${link("/components", "component")} or ${link("/blocks", "block")} and copy the files from its registry JSON into their target paths, including dependencies.</p>`,
    )
  } else if (guide.href === "/docs/agents") {
    out.push(
      "<h2>Inspect controls</h2>",
      "<p>Create the bridge before your components render. The snapshot lists registered controls by accessible name with their state and available actions.</p>",
      ...FRAMEWORKS.map((fw) =>
        code(
          `import { createAgent } from "${FRAMEWORK_INFO[fw].agentImport}"\n\nexport const agent = createAgent()\nagent.snapshot()`,
          "ts",
        ),
      ),
      "<h2>Run actions</h2>",
      '<p>Each step runs through the component API with <code>details.source === "agent"</code>.</p>',
      code(
        'await agent.act({\n  steps: [\n    { ref: "Project name", action: "setValue", args: ["Atlas"] },\n    { ref: "Save settings", action: "press" },\n  ],\n})',
        "ts",
      ),
    )
  } else {
    out.push(`<p>${link("/components", "Browse components")} · ${link("/blocks", "Browse blocks")}</p>`)
  }
  out.push(`<p>For agents: ${link(guide.markdown, guide.markdown.slice(1))}</p>`)
  return out.join("\n")
}

function primitiveIndex() {
  return PRIMITIVES.map((item) => {
    const usedBy = primitiveConsumers(item.name).map((consumer) => link(itemPath(consumer), consumer.title))
    return [
      `<h2 id="${esc(item.name)}">${esc(item.title)}</h2>`,
      `<p>${esc(item.description)}</p>`,
      usedBy.length ? `<p>Used by: ${usedBy.join(", ")}</p>` : "",
      `<p>Registry: ${link(`/r/react/${item.name}.json`, `${item.name}.json`)}</p>`,
    ]
      .filter(Boolean)
      .join("\n")
  }).join("\n")
}

function body(meta: PageMeta) {
  switch (meta.kind) {
    case "home":
      return [
        "<h1>UI components for humans &amp; agents</h1>",
        `<p>${esc(SITE_DESCRIPTION)}</p>`,
        `<p>${link("/docs", "Get started")} · ${link("/components", `${CATALOG_COMPONENTS.length} components`)} · ${link("/blocks", `${orderedBlocks.length} blocks & motion`)} · ${link("/llms.txt", "llms.txt")}</p>`,
        "<h2>Docs</h2>",
        guideLinks(),
        "<h2>Components</h2>",
        componentIndex(3),
        "<h2>Blocks &amp; Motion</h2>",
        blockIndex(3),
        "<h2>Frequently asked questions</h2>",
        ...FAQ.map((q) => `<h3>${esc(q.question)}</h3>\n<p>${esc(q.answer)}</p>`),
      ].join("\n")
    case "components":
      return [`<h1>Components</h1>`, `<p>${esc(meta.description)}</p>`, componentIndex(2)].join("\n")
    case "blocks":
      return [`<h1>Blocks</h1>`, `<p>${esc(meta.description)}</p>`, blockIndex(2)].join("\n")
    case "templates":
      return [
        `<h1>Templates</h1>`,
        `<p>${esc(meta.description)}</p>`,
        list(TEMPLATES.map(itemLink)),
      ].join("\n")
    case "primitives":
      return [`<h1>Primitives</h1>`, `<p>${esc(meta.description)}</p>`, primitiveIndex()].join("\n")
    case "brand":
      return [
        "<h1>Sodium Brand Kit</h1>",
        "<p>Marks, typography, and warm mineral surfaces for the Sodium website. Copy clean SVGs or CSS tokens directly.</p>",
        list(
          [
            "sodium-mark",
            "sodium-mark-mono",
            "sodium-mark-dark",
            "sodium-lockup-light",
            "sodium-lockup-dark",
            "sodium-app-icon",
          ].map((name) => link(`/brand/${name}.svg`, `${name}.svg`)),
        ),
      ].join("\n")
    case "guide":
      return guideBody(meta)
    default:
      return itemBody(meta.item!)
  }
}

function page(meta: PageMeta) {
  const crumbs = meta.crumbs.length
    ? `<nav aria-label="Breadcrumb"><ol>${meta.crumbs.map((c) => `<li>${link(c.path, c.name)}</li>`).join("")}</ol></nav>`
    : ""
  return `<div data-prerender>
<header>${link("/", SITE_NAME)} <nav aria-label="Main">${link("/primitives", "Primitives")} ${link("/components", "Components")} ${link("/blocks", "Blocks")} ${link("/templates", "Templates")} ${link("/docs", "Docs")}</nav></header>
${crumbs}
<main><article>
${body(meta)}
</article></main>
<footer><p>MIT components and blocks on UI SDK, for React and Solid. ${link("/llms.txt", "llms.txt")} · ${link("/brand", "Brand kit")} · ${link(REPOSITORY, "GitHub")}</p></footer>
</div>`
}

// ── Structured data ────────────────────────────────────────────────────────

const WEBSITE_ID = `${SITE_ORIGIN}/#website`
const SOFTWARE_ID = `${SITE_ORIGIN}/#software`
const sourceCode = {
  codeRepository: REPOSITORY,
  sameAs: [REPOSITORY],
  license: LICENSE,
  programmingLanguage: ["TypeScript", "CSS"],
  runtimePlatform: ["React 19", "Solid 2"],
  isAccessibleForFree: true,
}

function structuredData(meta: PageMeta) {
  const url = absoluteUrl(meta.path)
  const dateModified = modified(meta)
  const graph: Record<string, unknown>[] = []
  const breadcrumb = meta.crumbs.length
    ? {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: meta.crumbs.map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: c.name,
          item: absoluteUrl(c.path),
        })),
      }
    : undefined
  const webPage = (type: string | string[], extra: Record<string, unknown> = {}) => ({
    "@type": type,
    "@id": url,
    url,
    name: meta.title,
    description: meta.description,
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
    ...(dateModified ? { dateModified } : {}),
    ...(breadcrumb ? { breadcrumb: { "@id": breadcrumb["@id"] } } : {}),
    ...extra,
  })
  const itemList = (items: RegistryItem[]) => ({
    "@type": "ItemList",
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.title,
      url: absoluteUrl(itemPath(item)),
    })),
  })

  switch (meta.kind) {
    case "home":
      graph.push(
        {
          "@type": "WebSite",
          "@id": WEBSITE_ID,
          url: absoluteUrl("/"),
          name: SITE_NAME,
          description: SITE_DESCRIPTION,
          inLanguage: "en",
          sameAs: [REPOSITORY],
        },
        {
          "@type": "SoftwareSourceCode",
          "@id": SOFTWARE_ID,
          name: SITE_NAME,
          description: SITE_DESCRIPTION,
          url: absoluteUrl("/"),
          ...sourceCode,
        },
        // The home page answers common questions; FAQPage lets answer engines quote them directly.
        webPage(["WebPage", "FAQPage"], {
          about: { "@id": SOFTWARE_ID },
          mainEntity: FAQ.map((q) => ({
            "@type": "Question",
            name: q.question,
            acceptedAnswer: { "@type": "Answer", text: q.answer },
          })),
        }),
      )
      break
    case "components":
      graph.push(webPage("CollectionPage", { mainEntity: itemList(CATALOG_COMPONENTS) }))
      break
    case "blocks":
      graph.push(webPage("CollectionPage", { mainEntity: itemList(orderedBlocks) }))
      break
    case "primitives":
      graph.push(webPage("CollectionPage", { mainEntity: itemList(PRIMITIVES) }))
      break
    case "templates":
      graph.push(webPage("CollectionPage", { mainEntity: itemList(TEMPLATES) }))
      break
    case "guide":
      graph.push(
        webPage("TechArticle", {
          headline: meta.guide!.title,
          about: { "@id": SOFTWARE_ID },
          author: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
        }),
      )
      break
    case "component":
    case "block":
    case "template":
      graph.push(webPage("WebPage", { mainEntity: { "@id": `${url}#source` } }), {
        "@type": "SoftwareSourceCode",
        "@id": `${url}#source`,
        name: `${meta.item!.title} (${SITE_NAME})`,
        description: meta.item!.description,
        url,
        isPartOf: { "@id": SOFTWARE_ID },
        keywords: [
          meta.item!.title,
          noun(meta.item!),
          meta.item!.block?.group ?? meta.item!.category,
          "React",
          "Solid",
        ],
        ...(dateModified ? { dateModified } : {}),
        ...sourceCode,
      })
      break
    default:
      graph.push(webPage("WebPage"))
  }
  if (breadcrumb) graph.push(breadcrumb)
  // `<` is escaped so the JSON can never close the script element.
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replaceAll("<", "\\u003c")
}

// ── Head ───────────────────────────────────────────────────────────────────

const MANAGED = [
  /\s*<title>[^<]*<\/title>/,
  /\s*<meta\s+name="description"[^>]*>/,
  /\s*<meta\s+name="robots"[^>]*>/,
  /\s*<link\s+rel="canonical"[^>]*>/,
  /\s*<meta\s+property="og:(?:title|description|url)"[^>]*>/g,
]

function head(template: string, tags: string[]) {
  let html = template
  for (const pattern of MANAGED) html = html.replace(pattern, "")
  return html.replace(/\s*<\/head>/, `\n    ${tags.join("\n    ")}\n  </head>`)
}

function render(template: string, meta: PageMeta) {
  const url = absoluteUrl(meta.path)
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    `<meta name="robots" content="${ROBOTS}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    ...meta.markdown
      .filter((m) => m.href.endsWith(".md"))
      .map((m) => `<link rel="alternate" type="text/markdown" href="${esc(m.href)}" title="${esc(m.title)}" />`),
    `<script type="application/ld+json">${structuredData(meta)}</script>`,
  ]
  return head(template, tags).replace('<div id="app"></div>', `<div id="app">${page(meta)}</div>`)
}

function renderNotFound(template: string) {
  const tags = [
    `<title>${esc(NOT_FOUND_TITLE)}</title>`,
    `<meta name="description" content="${esc(SITE_DESCRIPTION)}" />`,
    '<meta name="robots" content="noindex" />',
  ]
  // Unknown paths still boot the app, which shows its own not-found page and suggestions.
  return head(template, tags).replace(
    '<div id="app"></div>',
    `<div id="app"><div data-prerender><main><h1>Page not found</h1><p>${link("/", "Go home")} · ${link("/components", "Browse components")} · ${link("/docs", "Read the docs")}</p></main></div></div>`,
  )
}

// ── Write ──────────────────────────────────────────────────────────────────

async function write(path: string, content: string) {
  const file = new URL(path, dist)
  await mkdir(dirname(file.pathname), { recursive: true })
  await writeFile(file, content)
}

const template = await readFile(new URL("index.html", dist), "utf8")
if (!template.includes('<div id="app"></div>'))
  throw new Error("dist/index.html is not a fresh Vite build; run pnpm build")

const paths = sitePaths()
for (const path of paths) {
  const meta = pageMeta(path)
  if (!meta || meta.path !== path) throw new Error(`${path} is not a canonical page`)
  await write(path === "/" ? "index.html" : `${path.slice(1)}.html`, render(template, meta))
}
await write("404.html", renderNotFound(template))
await write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
  .map((path) => {
    const date = modified(pageMeta(path)!)
    return `  <url><loc>${absoluteUrl(path)}</loc>${date ? `<lastmod>${date}</lastmod>` : ""}</url>`
  })
  .join("\n")}
</urlset>
`,
)
await write(
  "robots.txt",
  `# Sodium docs. Search engines, answer engines and AI agents are welcome.
# Agents: start at ${SITE_ORIGIN}/llms.txt for setup, rules and the component index.
# Every component and block also has Markdown docs at /r/<react|solid>/<name>.md.
User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=yes
Allow: /

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`,
)
console.log(`Prerendered ${paths.length} pages, 404.html, sitemap.xml and robots.txt.`)
