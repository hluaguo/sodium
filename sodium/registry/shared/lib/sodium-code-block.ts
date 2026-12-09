import { createChange, definePrimitive } from "@ui-sdk/core"

/** Framework-neutral parts of CodeBlock: a small monochrome tokenizer and the expand state. */

export type CodeTokenKind = "plain" | "comment" | "string" | "number" | "keyword"
export type CodeToken = { kind: CodeTokenKind; text: string }

const cLike = String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`
const hash = String.raw`(?<![^\s])#[^\n]*`
const markup = String.raw`<!--[\s\S]*?-->`
const dash = String.raw`--[^\n]*`
const strings = String.raw`"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|\x60(?:\\[\s\S]|[^\x60\\])*\x60`
const numbers = String.raw`\b(?:0x[\da-fA-F]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)\b`

const words = {
  js: "as async await break case catch class const continue default delete do else export extends false finally for from function if import in instanceof interface let new null of return satisfies static super switch this throw true try type typeof undefined var void while yield",
  py: "and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield",
  sh: "case do done echo elif else esac exit export fi for function if in local return then until while",
  rust: "as async await break const continue crate else enum false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while",
  go: "break case chan const continue default defer else fallthrough false for func go goto if import interface map nil package range return select struct switch true type var",
  sql: "and as asc by create delete desc distinct drop from group having in insert into is join left limit not null on or order select set table update values where",
  json: "true false null",
  css: "important",
} as const

type Grammar = { comments: string[]; keywords: string; caseless?: boolean; strings?: boolean }

const grammars: Record<string, Grammar> = {
  js: { comments: [cLike], keywords: words.js },
  py: { comments: [hash], keywords: words.py },
  sh: { comments: [hash], keywords: words.sh },
  rust: { comments: [cLike], keywords: words.rust },
  go: { comments: [cLike], keywords: words.go },
  sql: { comments: [dash, cLike], keywords: words.sql, caseless: true },
  json: { comments: [], keywords: words.json },
  css: { comments: [String.raw`\/\*[\s\S]*?\*\/`], keywords: words.css },
  html: { comments: [markup], keywords: "", strings: true },
  yaml: { comments: [hash], keywords: "true false null yes no" },
  text: { comments: [], keywords: "", strings: false },
}

const aliases: Record<string, keyof typeof grammars> = {
  javascript: "js",
  jsx: "js",
  ts: "js",
  tsx: "js",
  typescript: "js",
  mjs: "js",
  cjs: "js",
  java: "js",
  c: "js",
  cpp: "js",
  csharp: "js",
  swift: "js",
  kotlin: "js",
  python: "py",
  bash: "sh",
  shell: "sh",
  zsh: "sh",
  console: "sh",
  rs: "rust",
  golang: "go",
  scss: "css",
  xml: "html",
  svg: "html",
  vue: "html",
  svelte: "html",
  yml: "yaml",
  toml: "yaml",
  plaintext: "text",
  txt: "text",
}

const compiled = new Map<string, RegExp>()

function pattern(language: string) {
  const key = language.toLowerCase()
  const name = grammars[key] ? key : (aliases[key] ?? "text")
  const cached = compiled.get(name)
  if (cached) return cached
  const grammar = grammars[name]!
  const keywords = grammar.keywords ? String.raw`\b(?:${grammar.keywords.split(" ").join("|")})\b` : ""
  const groups = [
    grammar.comments.length ? `(${grammar.comments.join("|")})` : "(?!)",
    grammar.strings === false ? "(?!)" : `(${strings})`,
    name === "text" ? "(?!)" : `(${numbers})`,
    keywords ? `(${keywords})` : "(?!)",
  ]
  const regex = new RegExp(groups.join("|"), grammar.caseless ? "gi" : "g")
  compiled.set(name, regex)
  return regex
}

const kinds: CodeTokenKind[] = ["comment", "string", "number", "keyword"]

/**
 * Split code into lines of tokens. Comments, strings, numbers and keywords are
 * marked for monochrome emphasis; everything else is plain. Unknown languages
 * come back as plain text, one token per line.
 */
export function codeLines(code: string, language = "text"): CodeToken[][] {
  const source = code.replace(/\r\n?/g, "\n").replace(/\n$/, "")
  const tokens: CodeToken[] = []
  const regex = pattern(language)
  regex.lastIndex = 0
  let index = 0
  for (const match of source.matchAll(regex)) {
    if (match.index > index) tokens.push({ kind: "plain", text: source.slice(index, match.index) })
    const group = match.slice(1).findIndex((value) => value !== undefined)
    tokens.push({ kind: kinds[group] ?? "plain", text: match[0] })
    index = match.index + match[0].length
  }
  if (index < source.length) tokens.push({ kind: "plain", text: source.slice(index) })

  const lines: CodeToken[][] = [[]]
  for (const token of tokens) {
    token.text.split("\n").forEach((part, partIndex) => {
      if (partIndex > 0) lines.push([])
      if (part) lines.at(-1)!.push({ kind: token.kind, text: part })
    })
  }
  return lines
}

/** Parse `"3, 5-7"` or `[3, 5, 6, 7]` into a set of 1-based line numbers. */
export function codeHighlightSet(lines: string | number[] | undefined) {
  const set = new Set<number>()
  if (!lines) return set
  if (Array.isArray(lines)) {
    lines.forEach((line) => set.add(line))
    return set
  }
  for (const part of lines.split(",")) {
    const [from, to] = part.split("-").map((value) => Number.parseInt(value, 10))
    if (!Number.isFinite(from)) continue
    for (let line = from!; line <= (Number.isFinite(to) ? to! : from!); line++) set.add(line)
  }
  return set
}

export type CodeBlockProps = {
  /** The source text. It is what Copy writes. */
  code: string
  /** Language for monochrome emphasis and the header, like `"tsx"` or `"bash"`. Defaults to `"text"`. */
  language?: string
  /** File name shown in the header and used to name the block. */
  filename?: string
  /** Accessible name when there is no filename. Defaults to the language, then `"Code"`. */
  label?: string
  /** Show line numbers. They are never copied or read aloud. Defaults to `false`. */
  lineNumbers?: boolean
  /** Lines to mark, as `"3, 5-7"` or `[3, 5, 6, 7]` (1-based). */
  highlight?: string | number[]
  /** Wrap long lines instead of scrolling. Defaults to `false`. */
  wrap?: boolean
  /** Lines shown before a "Show all" button. Defaults to all lines. */
  collapsedLines?: number
  expanded?: boolean
  defaultExpanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
}

type CodeBlockState = { value: string; expanded: boolean }

export const codeBlockPrimitive = definePrimitive({
  name: "code-block",
  options: { code: "string", expanded: "boolean", defaultExpanded: "boolean", onExpandedChange: "callback" },
  controlled: ["expanded"],
  state: (options: Pick<CodeBlockProps, "code" | "expanded" | "defaultExpanded" | "onExpandedChange">) =>
    ({
      value: options.code ?? "",
      expanded: !!(options.expanded ?? options.defaultExpanded),
    }) as CodeBlockState,
  sync: (options) => ({
    value: options.code ?? "",
    ...(options.expanded === undefined ? {} : { expanded: !!options.expanded }),
  }),
  api: (context) => {
    const change = createChange(context)
    return {
      setExpanded(expanded: boolean) {
        const next = !!expanded
        if (context.store.get().expanded !== next) change("expanded", next, { reason: "toggle" })
      },
    }
  },
  agent: { actions: ["setExpanded"] },
  slots: (slot) => ({
    root: slot<{}, { value: string; expanded: boolean }>({
      attrs: (state) => ({ role: "group", "data-expanded": state.expanded ? "" : undefined }),
      state: (state) => ({ value: state.value, expanded: state.expanded }),
    }),
    toggle: slot({
      attrs: (state) => ({ type: "button", "aria-expanded": String(state.expanded) }),
      press: ({ api, store }) => api.setExpanded(!store.get().expanded),
    }),
  }),
})
