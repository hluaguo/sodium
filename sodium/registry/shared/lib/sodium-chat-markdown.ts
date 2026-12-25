export type ChatInline = { kind: "text" | "strong" | "em" | "code" | "link"; text: string; href?: string }
export type ChatBlock =
  | { kind: "paragraph"; inline: ChatInline[] }
  | { kind: "quote"; inline: ChatInline[] }
  | { kind: "heading"; level: number; inline: ChatInline[] }
  | { kind: "code"; code: string; language: string }
  | { kind: "list"; ordered: boolean; start: number; items: { depth: number; inline: ChatInline[] }[] }
  | { kind: "table"; head: ChatInline[][]; rows: ChatInline[][][] }
  | { kind: "rule" }

const inlinePattern =
  /`([^`]+)(?:`|$)|\*\*(?=\S)(.+?)(?:\*\*|$)|(?<![\w*])\*(?=[^\s*])([^*\n]*[^\s*])\*(?!\w)|\[([^\]]+)\]\(((?:https?:|mailto:)[^)\s]+)\)|(https?:\/\/[^\s<>)]*[^\s<>).,;:!?])/g

export function parseChatInline(source: string): ChatInline[] {
  const text = source.replace(/(?:\*{1,2}|`)$/, (mark, index: number) =>
    source.slice(0, index).split(mark).length % 2 ? "" : mark,
  )
  const found: ChatInline[] = []
  let from = 0
  for (const match of text.matchAll(inlinePattern)) {
    if (match.index > from) found.push({ kind: "text", text: text.slice(from, match.index) })
    const [, code, strong, em, label, href, url] = match
    if (code) found.push({ kind: "code", text: code })
    else if (strong) found.push({ kind: "strong", text: strong })
    else if (em) found.push({ kind: "em", text: em })
    else found.push({ kind: "link", text: label ?? url, href: href ?? url })
    from = match.index + match[0].length
  }
  if (from < text.length) found.push({ kind: "text", text: text.slice(from) })
  return found
}

const listPattern = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/
const fencePattern = /^\s*(`{3,}|~{3,})\s*([\w+#.-]*)/
const dividerPattern = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/
const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => parseChatInline(cell.trim()))

export function parseChatMarkdown(source: string): ChatBlock[] {
  const lines = source.replaceAll("\r\n", "\n").split("\n")
  const blocks: ChatBlock[] = []
  let paragraph: string[] = []
  const flush = () => {
    if (paragraph.length) blocks.push({ kind: "paragraph", inline: parseChatInline(paragraph.join("\n")) })
    paragraph = []
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const fence = line.match(fencePattern)
    if (fence) {
      flush()
      const code: string[] = []
      while (++i < lines.length && !lines[i].trim().startsWith(fence[1])) code.push(lines[i])
      blocks.push({ kind: "code", code: code.join("\n"), language: fence[2] })
      continue
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/)
    if (heading) {
      flush()
      blocks.push({ kind: "heading", level: heading[1].length, inline: parseChatInline(heading[2]) })
      continue
    }
    if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      flush()
      blocks.push({ kind: "rule" })
      continue
    }
    if (line.includes("|") && dividerPattern.test(lines[i + 1] ?? "") && lines[i + 1].includes("|")) {
      flush()
      const head = cells(line)
      const rows: ChatInline[][][] = []
      i++
      while (lines[i + 1]?.includes("|")) {
        const row = cells(lines[++i])
        rows.push(head.map((_, index) => row[index] ?? []))
      }
      blocks.push({ kind: "table", head, rows })
      continue
    }
    const item = line.match(listPattern)
    if (item) {
      flush()
      const ordered = /\d/.test(item[2])
      const entry = { depth: Math.min(3, Math.floor(item[1].length / 2)), inline: parseChatInline(item[3]) }
      const last = blocks[blocks.length - 1]
      if (last?.kind === "list" && (entry.depth || last.ordered === ordered)) last.items.push(entry)
      else blocks.push({ kind: "list", ordered, start: ordered ? parseInt(item[2], 10) : 1, items: [entry] })
      continue
    }
    if (line.startsWith(">")) {
      flush()
      const quote = [line.replace(/^>\s?/, "")]
      while (lines[i + 1]?.startsWith(">")) quote.push(lines[++i].replace(/^>\s?/, ""))
      blocks.push({ kind: "quote", inline: parseChatInline(quote.join("\n")) })
      continue
    }
    if (line.trim()) paragraph.push(line)
    else flush()
  }
  flush()
  return blocks
}

export const chatWords = (text: string) => text.split(/(?<=\s)(?=\S)/)
