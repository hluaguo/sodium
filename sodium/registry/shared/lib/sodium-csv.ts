export type CsvDelimiter = "," | "\t" | ";"
export type CsvOptions = {
  delimiter?: CsvDelimiter
  maxRows?: number
  maxColumns?: number
  maxCells?: number
}

export class CsvError extends Error {
  readonly line: number

  constructor(message: string, line: number) {
    super(`Line ${line}: ${message}`)
    this.name = "CsvError"
    this.line = line
  }
}

export function detectDelimiter(text: string): CsvDelimiter {
  const counts = { ",": 0, "\t": 0, ";": 0 }
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '"') quoted = !quoted
    else if (!quoted) {
      if (c === "," || c === "\t" || c === ";") counts[c]++
      if ((c === "\r" || c === "\n") && (counts[","] || counts["\t"] || counts[";"])) break
    }
  }
  if (counts["\t"] > counts[","] && counts["\t"] >= counts[";"]) return "\t"
  return counts[";"] > counts[","] ? ";" : ","
}

export function parseCsv(text: string, options: CsvOptions = {}): string[][] {
  const delimiter = options.delimiter ?? detectDelimiter(text)
  const rows: string[][] = []
  let row: string[] = []
  let line = 1
  let cells = 0
  let index = text.charCodeAt(0) === 0xfeff ? 1 : 0
  const atBreak = () => text[index] === "\r" || text[index] === "\n"
  const nextLine = () => {
    index += text[index] === "\r" && text[index + 1] === "\n" ? 2 : 1
    line++
  }
  while (index < text.length || row.length) {
    if (!row.length && atBreak()) {
      nextLine()
      continue
    }
    if (rows.length >= (options.maxRows ?? Infinity)) throw new CsvError("Too many rows.", line)
    if (row.length >= (options.maxColumns ?? Infinity)) throw new CsvError("Too many columns.", line)
    if (++cells > (options.maxCells ?? Infinity)) throw new CsvError("Too many cells.", line)
    if (text[index] === '"') {
      const opening = line
      const start = ++index
      while (index < text.length) {
        if (text[index] === '"') {
          if (text[index + 1] !== '"') break
          index += 2
        } else if (atBreak()) nextLine()
        else index++
      }
      if (index === text.length) throw new CsvError("Close the quoted field.", opening)
      row.push(text.slice(start, index).replaceAll('""', '"'))
      index++
      if (index < text.length && !atBreak() && text[index] !== delimiter)
        throw new CsvError("Expected a separator or line break after the closing quote.", line)
    } else {
      const start = index
      while (index < text.length && !atBreak() && text[index] !== delimiter) {
        if (text[index] === '"') throw new CsvError("Quote the whole field and double any quotes inside it.", line)
        index++
      }
      row.push(text.slice(start, index))
    }
    if (text[index] === delimiter) index++
    else {
      rows.push(row)
      row = []
      if (atBreak()) nextLine()
    }
  }
  return rows
}

export function toCsv(
  rows: readonly (readonly (string | number)[])[],
  options: { delimiter?: CsvDelimiter; escapeFormulas?: boolean } = {},
): string {
  const delimiter = options.delimiter ?? ","
  const cell = (value: string | number) => {
    let text = String(value)
    if (
      options.escapeFormulas &&
      typeof value === "string" &&
      /^[\s\p{Cc}]*[=+\-@＝＋－＠]/u.test(text) &&
      !/^[+-](?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)
    )
      text = "'" + text
    return /["\r\n]/.test(text) || text.includes(delimiter) ? `"${text.replaceAll('"', '""')}"` : text
  }
  return rows.map((row) => (row.length === 1 && row[0] === "" ? '""' : row.map(cell).join(delimiter))).join("\n")
}
