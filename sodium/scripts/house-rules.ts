import { execFileSync } from "node:child_process"
import { createRequire } from "node:module"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, extname, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { parseSync } from "oxc-parser"
import { showcaseItems } from "../registry/registry.ts"

export type Violation = { rule: string; file: string; line: number; message: string }
type Source = { file: string; text: string }

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..")

const lineAt = (text: string, index: number) => text.slice(0, index).split("\n").length

const reactPackages = ["react", "react-dom", "@ui-sdk/react"]
const solidPackages = ["solid-js", "@solidjs/", "@ui-sdk/solid"]

type Boundary = { from: string; except?: string; forbid: string[]; why: string }

export const boundaries: Boundary[] = [
  {
    from: "sodium/registry/solid/",
    forbid: [...reactPackages, "sodium/registry/react/"],
    why: "Solid wrappers are native Solid 2. Share behavior through registry/shared/lib and styles through registry/shared/ui.",
  },
  {
    from: "sodium/registry/react/",
    forbid: [...solidPackages, "sodium/registry/solid/"],
    why: "React wrappers are native React 19. Share behavior through registry/shared/lib and styles through registry/shared/ui.",
  },
  {
    from: "sodium/registry/shared/",
    forbid: [...reactPackages, ...solidPackages, "sodium/registry/solid/", "sodium/registry/react/"],
    why: "Shared files are installed next to both frameworks' wrappers. Use DOM APIs and @ui-sdk/core only, and let each wrapper bind them.",
  },
  {
    from: "sodium/",
    forbid: ["site/", "scripts/", "tests/", "sodium-mcp/"],
    why: "The registry is published on its own. The docs site, root tooling and the MCP server may import it, never the reverse.",
  },
  {
    from: "site/",
    forbid: ["sodium-mcp/"],
    why: "The docs site ships to users; the MCP server is a separate package that drives the site from outside.",
  },
]

const aliases = (file: string): [string, string][] => [
  ["@registry/", "sodium/registry/"],
  ["@site/", "site/"],
  [
    "@/components/ui/",
    file.startsWith("sodium/registry/react/") ? "sodium/registry/react/ui/" : "sodium/registry/solid/ui/",
  ],
  ["@/lib/", "sodium/registry/shared/lib/"],
]

const importPattern =
  /(?:\bimport|\bexport)\s[^'"`;]*?\bfrom\s*["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)|\bimport\s+["']([^"']+)["']|@import\s+(?:url\()?["']([^"']+)["']/g

function target(file: string, specifier: string) {
  if (specifier.startsWith(".")) return relative(repoRoot, resolve(repoRoot, dirname(file), specifier)) + "/"
  for (const [alias, path] of aliases(file))
    if (specifier.startsWith(alias)) return path + specifier.slice(alias.length)
  return null
}

function matchesPackage(specifier: string, name: string) {
  return name.endsWith("/") ? specifier.startsWith(name) : specifier === name || specifier.startsWith(name + "/")
}

export function checkBoundaries({ file, text }: Source): Violation[] {
  const rules = boundaries.filter((rule) => file.startsWith(rule.from))
  if (!rules.length) return []
  const found: Violation[] = []
  for (const match of text.matchAll(importPattern)) {
    const specifier = match[1] ?? match[2] ?? match[3] ?? match[4]
    const path = target(file, specifier)
    for (const rule of rules) {
      const hit = rule.forbid.find((entry) =>
        !entry.startsWith("@") && entry.endsWith("/")
          ? path?.startsWith(entry)
          : !path && matchesPackage(specifier, entry),
      )
      if (!hit) continue
      found.push({
        rule: "boundary",
        file,
        line: lineAt(text, match.index),
        message: `${rule.from} must not import "${specifier}" (${hit}). ${rule.why}`,
      })
    }
  }
  return found
}

const timerPattern = /\b(?:set(?:Timeout|Interval))\s*\(/g

export const timerAdvice =
  "A timer usually patches an ordering problem and gets copied by the next change. Wait on the signal itself " +
  "(transitionend/animationend, animation.finished, scrollend, ResizeObserver/MutationObserver, a promise the caller " +
  "returns) or derive the state reactively. Real product timing (copy-feedback reset, autoplay, a clock, a simulated " +
  "delay in an example) may raise the budget by hand in the same commit, with the reason in the commit message."

export const countTimers = (text: string) => [...text.matchAll(timerPattern)].length

export function checkTimers(sources: Source[], budget: Record<string, number>, budgetFile: string): Violation[] {
  const found: Violation[] = []
  const counts = new Map(sources.map(({ file, text }) => [file, countTimers(text)]))
  for (const [file, count] of counts) {
    const allowed = budget[file] ?? 0
    if (count > allowed)
      found.push({
        rule: "timer-budget",
        file,
        line: 1,
        message: `${count} setTimeout/setInterval calls, budget ${allowed}. ${timerAdvice}`,
      })
  }
  for (const [file, allowed] of Object.entries(budget)) {
    const count = counts.get(file) ?? 0
    if (count < allowed)
      found.push({
        rule: "timer-budget",
        file: budgetFile,
        line: 1,
        message: `${file} now has ${count} timers but its budget is ${allowed}. Lock the improvement in with --update-budget.`,
      })
  }
  return found
}

export function lowerBudget(sources: Source[], budget: Record<string, number>) {
  const counts = new Map(sources.map(({ file, text }) => [file, countTimers(text)]))
  const next: Record<string, number> = {}
  for (const file of Object.keys(budget).sort()) {
    const count = Math.min(budget[file], counts.get(file) ?? 0)
    if (count) next[file] = count
  }
  return next
}

const scriptFile = /\.[cm]?[jt]sx?$/

function delimitedRanges(text: string, lineComments: boolean, includeStrings = false) {
  const ranges: [number, number][] = []
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (char === '"' || char === "'") {
      const start = i
      for (i++; i < text.length && text[i] !== char; i++) if (text[i] === "\\") i++
      if (includeStrings) ranges.push([start, i + 1])
    } else if (char === "/" && text[i + 1] === "*") {
      const end = text.indexOf("*/", i + 2)
      const stop = end < 0 ? text.length : end + 2
      ranges.push([i, stop])
      i = stop - 1
    } else if (lineComments && char === "/" && text[i + 1] === "/") {
      const end = text.indexOf("\n", i)
      const stop = end < 0 ? text.length : end
      ranges.push([i, stop])
      i = stop - 1
    }
  }
  return ranges
}

export function commentRanges(file: string, text: string): [number, number][] {
  if (scriptFile.test(file)) return parseSync(file, text).comments.map((comment) => [comment.start, comment.end])
  if (file.endsWith(".css")) return delimitedRanges(text, false)
  if (/\.jsonc?$/.test(file)) return delimitedRanges(text, true)
  if (file.endsWith(".html"))
    return [...text.matchAll(/<!--[\s\S]*?-->/g)].map((match) => [match.index, match.index + match[0].length])
  return []
}

function motionCss(text: string) {
  let result = ""
  let cursor = 0
  for (const [start, end] of delimitedRanges(text, false, true)) {
    result += text.slice(cursor, start) + text.slice(start, end).replace(/[^\n]/g, " ")
    cursor = end
  }
  return result + text.slice(cursor)
}

const licenseBanner = `/*!\n${readFileSync(resolve(repoRoot, "sodium/LICENSE"), "utf8").trim()}\n*/`

export function checkComments({ file, text }: Source): Violation[] {
  const ranges = commentRanges(file, text).filter(
    ([start, end]) => !(start === 0 && file.endsWith(".css") && text.slice(start, end) === licenseBanner),
  )
  return ranges.map(([start]) => ({
    rule: "no-comments",
    file,
    line: lineAt(text, start),
    message:
      "Comments aren't allowed: nothing enforces them, they go stale, and the next change copies whatever they excuse. " +
      "Let names and structure carry the meaning, turn a rule into a house rule, lint or test, put an oxlint exception " +
      "in .oxlintrc.json overrides, and put product documentation in registry metadata or docs/.",
  }))
}

const motionDeclaration = /(?<![\w-])(transition|animation)(-duration|-delay|-property)?\s*:\s*([^;{}]+)/g
const layoutProperties =
  /(?<![\w-])((?:(?:min|max)-)?(?:width|height|inline-size|block-size)|top|right|bottom|left|inset(?:-[a-z-]+)?|margin(?:-[a-z-]+)?|padding(?:-[a-z-]+)?|flex-basis|grid-template-(?:rows|columns)|box-shadow|filter|all)(?![\w-])/
const flowDisclosures = new Set(["accordion.css", "collapsible.css", "json-viewer.css"])

export function checkMotionCss({ file, text }: Source): Violation[] {
  const found: Violation[] = []
  const css = motionCss(text)
  for (const match of css.matchAll(motionDeclaration)) {
    const [, kind, part = "", value] = match
    const line = lineAt(css, match.index)
    const timing = value.replace(/\bvar\([^)]*\)/g, "var()")
    const literal =
      part !== "-property" && timing.match(/(?<![\w.-])(?:\d*\.)?\d+m?s\b/g)?.find((time) => parseFloat(time) !== 0)
    if (literal && !/sibling-index\(\)|--sd-stagger/.test(timing))
      found.push({
        rule: "motion-duration",
        file,
        line,
        message: `${kind}${part} uses the literal ${literal}. Every duration goes through a --sd-duration* token so reduced motion and users' tuning reach it.`,
      })
    if (kind !== "transition" || part === "-duration" || part === "-delay") continue
    const property = value.match(layoutProperties)?.[1]
    if (!property || (property === "height" && flowDisclosures.has(file.split("/").pop()!))) continue
    found.push({
      rule: "motion-property",
      file,
      line,
      message: `Transitioning "${property}" reflows or repaints every frame. Animate transform (translate, scale, rotate) and opacity; for size changes, scale a layer or crossfade.`,
    })
  }
  for (const block of css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/g)) {
    const reported = new Set<string>()
    for (const declaration of block[2].matchAll(/(?<![\w-])([a-z-]+)\s*:\s*([^;}]*)/g)) {
      const [, property, value] = declaration
      const blur = property === "filter" && value.includes("blur(")
      const layout = property !== "filter" && property !== "all" && property.match(layoutProperties)?.[0] === property
      if ((!blur && !layout) || reported.has(property)) continue
      reported.add(property)
      found.push({
        rule: "motion-property",
        file,
        line: lineAt(css, block.index + block[0].indexOf(declaration[0])),
        message: `@keyframes ${block[1]} animates "${property}"${blur ? " with blur()" : ""}. Keyframes animate transform and opacity only.`,
      })
    }
  }
  return found
}

type SyntaxNode = { type: string; start: number; end: number; [key: string]: unknown }
const isNode = (value: unknown): value is SyntaxNode =>
  typeof value === "object" && value !== null && "type" in value && typeof value.type === "string"
const childrenOf = (node: SyntaxNode) => Object.values(node).flat().filter(isNode)
const calledName = ({ type, callee }: SyntaxNode) => {
  if (type !== "CallExpression" || !isNode(callee)) return
  const name = callee.type === "MemberExpression" ? callee.property : callee
  return isNode(name) ? name.name : undefined
}
const firstArgument = (node: SyntaxNode) => (node.arguments as SyntaxNode[])[0]
const timeToken = /^--[\w-]*(?:duration|delay|stagger)/
const convertsUnit = /\.endsWith\(\s*["'`]ms["'`]\s*\)/

export function checkTokenTimes({ file, text }: Source): Violation[] {
  if (!text.includes("getPropertyValue")) return []
  const found: Violation[] = []
  const readsTime = (node: SyntaxNode | undefined, times: Set<unknown>): boolean => {
    if (!node) return false
    if (node.type === "Identifier") return times.has(node.name)
    const name = calledName(node)
    if (name === "getPropertyValue") {
      const token = firstArgument(node)
      if (!token) return false
      return token.type === "Identifier" || (token.type === "Literal" && timeToken.test(String(token.value)))
    }
    if (name === "trim") return readsTime((node.callee as SyntaxNode).object as SyntaxNode, times)
    if (node.type === "LogicalExpression") return readsTime(node.left as SyntaxNode, times)
    if (["ParenthesizedExpression", "ChainExpression", "TSNonNullExpression", "TSAsExpression"].includes(node.type))
      return readsTime(node.expression as SyntaxNode, times)
    return false
  }
  const visit = (node: SyntaxNode, times: Set<unknown>, converts: boolean) => {
    if (/Function/.test(node.type) && isNode(node.body)) {
      times = new Set(times)
      converts = convertsUnit.test(text.slice(node.start, node.end))
    }
    if (node.type === "VariableDeclarator" && isNode(node.id) && node.id.type === "Identifier") {
      if (readsTime(node.init as SyntaxNode, times)) times.add(node.id.name)
      else times.delete(node.id.name)
    }
    const number = ["parseFloat", "parseInt", "Number"].includes(String(calledName(node)))
      ? firstArgument(node)
      : node.type === "UnaryExpression" && node.operator === "+"
        ? (node.argument as SyntaxNode)
        : undefined
    if (!converts && readsTime(number, times))
      found.push({
        rule: "token-unit",
        file,
        line: lineAt(text, node.start),
        message:
          "The build shortens 300ms to .3s, so reading a CSS time as a plain number turns 300 into 0.3. Convert the " +
          'unit first: tokenMs from site/lib/motion.ts on the site, or the endsWith("ms") helper in ' +
          "sodium-flip.ts in the registry.",
      })
    for (const child of childrenOf(node)) visit(child, times, converts)
  }
  visit(parseSync(file, text).program as unknown as SyntaxNode, new Set(), false)
  return found
}

const compositorProperties = new Set(["transform", "translate", "scale", "rotate", "opacity", "none"])

function transitionParts(value: string) {
  const parts: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < value.length; i++) {
    if (value[i] === "(") depth++
    else if (value[i] === ")") depth--
    else if (value[i] === "," && !depth) {
      parts.push(value.slice(start, i))
      start = i + 1
    }
  }
  return [...parts, value.slice(start)]
}

export const blockStyles = new Map<string, boolean>()
for (const item of showcaseItems)
  for (const file of item.sharedFiles)
    if (file.path.endsWith(".css")) {
      const path = `sodium/registry/${file.path}`
      blockStyles.set(path, (blockStyles.get(path) ?? true) && item.category === "Motion")
    }

const fontSheet = /^@fontsource(?!.*\.woff2)|(?:^|\/)fonts?[\w-]*\.css$/

export function checkFontSheets({ file, text }: Source): Violation[] {
  if (!/\bimport\(/.test(text)) return []
  const found: Violation[] = []
  const visit = (node: SyntaxNode) => {
    const source = node.type === "ImportExpression" ? (node.source as SyntaxNode) : undefined
    if (source?.type === "Literal" && fontSheet.test(String(source.value)))
      found.push({
        rule: "runtime-font-sheet",
        file,
        line: lineAt(text, node.start),
        message:
          "Chrome can unload every typeface declared in CSS when a stylesheet with @font-face rules arrives later, so " +
          "a playing film draws in fallback type. Import the .woff2 file and register it with new FontFace(), as " +
          "filmFonts does in site/lib/film-fonts.ts.",
      })
    for (const child of childrenOf(node)) visit(child)
  }
  visit(parseSync(file, text).program as unknown as SyntaxNode)
  return found
}

export function checkBlockMotion({ file, text }: Source, motionOnly = blockStyles.get(file)): Violation[] {
  if (motionOnly === undefined) return []
  const css = motionCss(text)
  const found: Violation[] = []
  const report = (index: number, message: string) =>
    found.push({ rule: "block-motion", file, line: lineAt(css, index), message })
  for (const match of css.matchAll(/(?<![-\w])transition(?:-property)?\s*:([^;{}]+)/g))
    for (const part of transitionParts(match[1])) {
      const property = part.trim().split(/\s+/)[0]
      if (!compositorProperties.has(property))
        report(
          match.index,
          `Blocks and motion effects transition only transform, translate, scale, rotate and opacity, not "${property}". ` +
            "Crossfade a layer for color or size changes.",
        )
    }
  for (const match of css.matchAll(/backdrop-filter\s*:\s*[^;{}]*blur\(/g))
    report(
      match.index,
      "Backdrop blur repaints everything behind it every frame. Use an opaque or translucent surface token.",
    )
  if (!motionOnly)
    for (const match of css.matchAll(/(?<![-\w])filter\s*:\s*[^;{}]*blur\(/g))
      report(
        match.index,
        "Application blocks don't blur. Only Motion showcases may use static, pre-blurred decoration.",
      )
  for (const keyframes of css.matchAll(/@keyframes\s+[^{}]+\{/g)) {
    let depth = 1
    let end = keyframes.index + keyframes[0].length
    for (; end < css.length && depth; end++) depth += css[end] === "{" ? 1 : css[end] === "}" ? -1 : 0
    const body = css.slice(keyframes.index, end)
    const filter = body.match(/(?<![-\w])(?:backdrop-)?filter\s*:/)
    if (filter)
      report(
        keyframes.index + filter.index!,
        "Never animate a filter: it repaints every frame. Animate opacity or transform.",
      )
  }
  return found
}

const demoPattern = /^sodium\/registry\/(?:solid|react)\/(?:examples\/[\w-]+|variants\/([\w-]+)\/[\w-]+)\.tsx$/

export function checkDemo({ file, text }: Source): Violation[] {
  const match = file.match(demoPattern)
  if (!match) return []
  const found: Violation[] = []
  if (!/export \{ Example \}|export function Example\b|export const Example\b/.test(text))
    found.push({
      rule: "demo",
      file,
      line: 1,
      message:
        "Examples and variants export `Example`: the docs site, parity tests and the registry load them by that name.",
    })
  const component = match[1]
  if (component && !text.includes(`from "@/components/ui/${component}"`))
    found.push({
      rule: "demo",
      file,
      line: 1,
      message: `A ${component} variant shows another complete way to use ${component}: import it from "@/components/ui/${component}".`,
    })
  return found
}

export const markdownAllowed = [
  /^(?:sodium\/|sodium-mcp\/)?(?:AGENTS|README)\.md$/,
  /^sodium\/DESIGN\.md$/,
  /^frames\/(?:README|ARCHITECTURE|kit\/(?:(?:films|vendor)\/)?README)\.md$/,
  /^frames\/kit\/assets\/[a-z0-9-]+\/ART\.md$/,
  /^frames\/skills\/sodium-frames\/SKILL\.md$/,
  /^docs\/[a-z-]+\.md$/,
  /^skills\/(?:extract-taste|improve-ui|review-motion|sodium-cli|sodium-mcp|sodium-motion)\/SKILL\.md$/,
]

export function checkMarkdown(files: string[]): Violation[] {
  return files
    .filter((file) => !markdownAllowed.some((pattern) => pattern.test(file)))
    .map((file) => ({
      rule: "markdown",
      file,
      line: 1,
      message:
        "Ad hoc Markdown goes stale and can't be enforced. Put durable rules into a check (sodium/scripts/house-rules.ts, " +
        "lint, tests), product docs into docs/ or a README, and keep notes out of the repository. Add a pattern to " +
        "markdownAllowed only for a new kind of published document.",
    }))
}

type ModernWebException = { file: string; rule: string; reason: string }

export const modernWebExceptions: ModernWebException[] = []

type LegacyScan = {
  guides: {
    guideId: string
    rules: { ruleId: string; summary: string; findings: { file: string; line: number }[] }[]
  }[]
}

export function modernWebViolations(scan: LegacyScan, exceptions = modernWebExceptions): Violation[] {
  return scan.guides.flatMap((guide) =>
    guide.rules.flatMap((rule) =>
      rule.findings
        .map((finding) => ({ ...finding, file: relative(repoRoot, finding.file) }))
        .filter(({ file }) => !exceptions.some((entry) => entry.file === file && entry.rule === rule.ruleId))
        .map(({ file, line }) => ({
          rule: `modern-web/${rule.ruleId}`,
          file,
          line,
          message:
            `${rule.summary} Read the guide with \`pnpm --filter sodium exec modern-web-guidance retrieve ${guide.guideId}\`. ` +
            "If the finding matches the rule's dropWhen rubric, add it to modernWebExceptions with the reason.",
        })),
    ),
  )
}

function checkModernWeb(roots: readonly string[]) {
  const cli = createRequire(import.meta.url).resolve("modern-web-guidance/skills/modern-web-guidance/modern-web.mjs")
  const output = execFileSync(
    process.execPath,
    [
      cli,
      "legacy-scan",
      ...roots.map((root) => resolve(repoRoot, root)),
      "--json",
      "--include-docs-and-tests",
      "--max-files",
      "0",
    ],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  )
  return modernWebViolations(JSON.parse(output) as LegacyScan)
}

const scopes = {
  sodium: {
    roots: ["sodium/registry", "sodium/scripts", "sodium/tests", "sodium/bench"],
    budget: "sodium/scripts/timer-budget.json",
    motionCss: "sodium/registry/",
    markdown: false,
    modernWeb: ["sodium/registry"],
    comments: ["sodium"],
  },
  site: {
    roots: ["site", "scripts", "tests", "vite.config.ts"],
    budget: "scripts/timer-budget.json",
    motionCss: null,
    markdown: true,
    modernWeb: ["site"],
    comments: [
      "site",
      "scripts",
      "tests",
      "sodium-mcp",
      "vite.config.ts",
      "index.html",
      ".oxlintrc.json",
      "wrangler.jsonc",
      "tsconfig.json",
      "tsconfig.base.json",
    ],
  },
} as const

const codeExtensions = new Set([".ts", ".tsx", ".css"])
const ownFixtures = new Set(["sodium/tests/house-rules.test.ts"])

function listFiles(roots: readonly string[], pattern: string[]) {
  const output = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ...roots, ...pattern],
    {
      cwd: repoRoot,
      encoding: "utf8",
    },
  )
  return output.split("\0").filter((file) => file && existsSync(resolve(repoRoot, file)))
}

export function run(scope: keyof typeof scopes, update = false) {
  const config = scopes[scope]
  const sources = listFiles(config.roots, [])
    .filter(
      (file) => codeExtensions.has(extname(file)) && !/(?:^|\/)tests\/results\//.test(file) && !ownFixtures.has(file),
    )
    .map((file) => ({ file, text: readFileSync(resolve(repoRoot, file), "utf8") }))
  const budgetPath = resolve(repoRoot, config.budget)
  const budget: Record<string, number> = existsSync(budgetPath) ? JSON.parse(readFileSync(budgetPath, "utf8")) : {}
  const scripts = sources.filter(({ file }) => file.endsWith(".ts") || file.endsWith(".tsx"))
  if (update) writeFileSync(budgetPath, JSON.stringify(lowerBudget(scripts, budget), null, 2) + "\n")
  const current = update ? JSON.parse(readFileSync(budgetPath, "utf8")) : budget
  return [
    ...sources.flatMap(checkBoundaries),
    ...listFiles(config.comments, [])
      .filter((file) => /\.(?:[cm]?[jt]sx?|css|jsonc?|html)$/.test(file) && !/(?:^|\/)tests\/results\//.test(file))
      .flatMap((file) => checkComments({ file, text: readFileSync(resolve(repoRoot, file), "utf8") })),
    ...sources.flatMap(checkDemo),
    ...scripts.flatMap(checkTokenTimes),
    ...scripts.flatMap(checkFontSheets),
    ...sources.flatMap((source) => checkBlockMotion(source)),
    ...checkTimers(scripts, current, config.budget),
    ...(config.motionCss
      ? sources.filter(({ file }) => file.startsWith(config.motionCss) && file.endsWith(".css")).flatMap(checkMotionCss)
      : []),
    ...(config.markdown ? checkMarkdown(listFiles([], ["*.md", "**/*.md"])) : []),
    ...checkModernWeb(config.modernWeb),
  ]
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const scope = process.argv.find((arg) => arg.startsWith("--scope="))?.slice(8) as keyof typeof scopes | undefined
  if (!scope || !(scope in scopes)) {
    console.error(`Usage: house-rules.ts --scope=${Object.keys(scopes).join("|")} [--update-budget]`)
    process.exit(2)
  }
  const violations = run(scope, process.argv.includes("--update-budget"))
  for (const { rule, file, line, message } of violations) console.error(`${file}:${line}  ${rule}  ${message}`)
  if (violations.length) {
    console.error(
      `\n${violations.length} house-rule violation${violations.length === 1 ? "" : "s"} (sodium/scripts/house-rules.ts).`,
    )
    process.exit(1)
  }
}
